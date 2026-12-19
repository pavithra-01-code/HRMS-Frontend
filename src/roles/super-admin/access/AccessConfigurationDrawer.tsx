import { Check, ChevronDown, Search, Settings2 } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';

import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import type { PermissionItem, RoleMatrixItem } from '@/services/hrms/access';
import { cn } from '@/utils/cn';

import { isSensitivePermission, moduleIcon, sortModules } from './accessModuleMeta';

type Props = {
  open: boolean;
  role: RoleMatrixItem | null;
  permissions: PermissionItem[];
  saving: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (permissionIds: string[]) => Promise<void> | void;
};

function setsEqual(a: string[], b: string[]) {
  if (a.length !== b.length) return false;
  const left = new Set(a);
  return b.every((id) => left.has(id));
}

export function AccessConfigurationDrawer({
  open,
  role,
  permissions,
  saving,
  onOpenChange,
  onSave,
}: Props) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [baselineIds, setBaselineIds] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [confirmClose, setConfirmClose] = useState(false);
  const [confirmSave, setConfirmSave] = useState(false);

  useEffect(() => {
    if (!open || !role) return;
    const ids = [...(role.permissionIds ?? [])];
    setSelectedIds(ids);
    setBaselineIds(ids);
    setSearch('');
    setExpanded(new Set());
  }, [open, role]);

  const dirty = useMemo(() => !setsEqual(selectedIds, baselineIds), [selectedIds, baselineIds]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const modules = useMemo(() => sortModules([...new Set(permissions.map((p) => p.module))]), [permissions]);

  const needle = search.trim().toLowerCase();

  const filteredByModule = useMemo(() => {
    const map = new Map<string, PermissionItem[]>();
    for (const module of modules) {
      const items = permissions.filter((item) => {
        if (item.module !== module) return false;
        if (!needle) return true;
        return `${item.module} ${item.name} ${item.code}`.toLowerCase().includes(needle);
      });
      if (items.length > 0) map.set(module, items);
    }
    return map;
  }, [modules, permissions, needle]);

  const modulesWithSelection = useMemo(() => {
    let count = 0;
    for (const module of modules) {
      const items = permissions.filter((p) => p.module === module);
      if (items.some((item) => selectedSet.has(item.id))) count += 1;
    }
    return count;
  }, [modules, permissions, selectedSet]);

  const coverage = permissions.length === 0 ? 0 : Math.round((selectedIds.length / permissions.length) * 100);

  const newlySensitive = useMemo(() => {
    const baseline = new Set(baselineIds);
    return permissions.filter(
      (item) => selectedSet.has(item.id) && !baseline.has(item.id) && isSensitivePermission(item.code),
    );
  }, [baselineIds, permissions, selectedSet]);

  function togglePermission(id: string, checked: boolean) {
    setSelectedIds((current) =>
      checked ? (current.includes(id) ? current : [...current, id]) : current.filter((x) => x !== id),
    );
  }

  function moduleState(items: PermissionItem[]): boolean | 'indeterminate' {
    const selected = items.filter((item) => selectedSet.has(item.id)).length;
    if (selected === 0) return false;
    if (selected === items.length) return true;
    return 'indeterminate';
  }

  function toggleModule(items: PermissionItem[], checked: boolean) {
    const ids = items.map((item) => item.id);
    setSelectedIds((current) => {
      if (checked) {
        const set = new Set(current);
        ids.forEach((id) => set.add(id));
        return [...set];
      }
      const remove = new Set(ids);
      return current.filter((id) => !remove.has(id));
    });
  }

  function expandAll() {
    setExpanded(new Set(filteredByModule.keys()));
  }

  function collapseAll() {
    setExpanded(new Set());
  }

  function requestClose(next: boolean) {
    if (!next && dirty) {
      setConfirmClose(true);
      return;
    }
    onOpenChange(next);
  }

  function discard() {
    setSelectedIds([...baselineIds]);
  }

  async function persist() {
    await onSave(selectedIds);
    setBaselineIds([...selectedIds]);
    setConfirmSave(false);
  }

  function requestSave() {
    if (newlySensitive.length > 0) {
      setConfirmSave(true);
      return;
    }
    void persist();
  }

  return (
    <>
      <Sheet open={open} onOpenChange={requestClose}>
        <SheetContent
          side="right"
          showCloseButton
          className={cn(
            'flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-none',
            'md:w-[min(42rem,38vw)] md:min-w-[22rem] md:max-w-[42rem]',
          )}
        >
          <SheetHeader className="shrink-0 space-y-3 border-b border-border/80 bg-card/80 px-5 py-4 pr-12">
            <div className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
                <Settings2 className="size-4" />
              </span>
              <div>
                <SheetTitle className="text-base">Access Configuration</SheetTitle>
                <SheetDescription className="text-xs">
                  Grant modules and actions for this role.
                </SheetDescription>
              </div>
            </div>

            {role ? (
              <div className="rounded-xl border border-primary/25 bg-primary/5 px-3.5 py-3">
                <p className="text-sm font-semibold text-foreground">{role.name}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {role.description?.trim() ||
                    (role.isSystem ? 'Built-in system role' : 'Custom company role')}
                </p>
              </div>
            ) : null}

            <div className="grid grid-cols-3 gap-2">
              <SummaryTile tone="violet" label="Modules" value={String(modulesWithSelection)} />
              <SummaryTile tone="info" label="Permissions" value={String(selectedIds.length)} />
              <SummaryTile
                tone="success"
                label="Coverage"
                value={`${coverage}%`}
                icon={<Check className="size-3.5" />}
              />
            </div>
          </SheetHeader>

          <div className="flex shrink-0 items-center gap-2 border-b border-border/60 px-5 py-3">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search modules or permissions..."
                className="h-9 pl-8"
              />
            </div>
            <Button type="button" variant="outline" size="sm" className="shrink-0" onClick={expandAll}>
              Expand All
            </Button>
            <Button type="button" variant="ghost" size="sm" className="shrink-0" onClick={collapseAll}>
              Collapse
            </Button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
            <ul className="space-y-1.5">
              {[...filteredByModule.entries()].map(([module, items]) => {
                const Icon = moduleIcon(module);
                const allItems = permissions.filter((p) => p.module === module);
                const selectedCount = allItems.filter((item) => selectedSet.has(item.id)).length;
                const state = moduleState(allItems);
                const isOpen = expanded.has(module) || Boolean(needle);
                return (
                  <li
                    key={module}
                    className="overflow-hidden rounded-xl border border-border/70 bg-card/60"
                  >
                    <div className="flex items-center gap-2 px-3 py-2.5">
                      <Checkbox
                        checked={state}
                        onCheckedChange={(value) => toggleModule(allItems, value === true)}
                        aria-label={`Select all ${module}`}
                      />
                      <button
                        type="button"
                        className="flex min-w-0 flex-1 items-center gap-2 text-left"
                        onClick={() =>
                          setExpanded((current) => {
                            const next = new Set(current);
                            if (next.has(module)) next.delete(module);
                            else next.add(module);
                            return next;
                          })
                        }
                      >
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted/80 text-muted-foreground">
                          <Icon className="size-3.5" />
                        </span>
                        <span className="min-w-0 flex-1 truncate text-sm font-medium">{module}</span>
                        <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                          {selectedCount}/{allItems.length}
                        </span>
                        <ChevronDown
                          className={cn(
                            'size-4 shrink-0 text-muted-foreground transition-transform',
                            isOpen && 'rotate-180',
                          )}
                        />
                      </button>
                    </div>
                    {isOpen ? (
                      <ul className="space-y-1 border-t border-border/50 bg-background/40 px-3 py-2">
                        {items.map((item) => (
                          <li key={item.id}>
                            <label className="flex cursor-pointer items-start gap-2.5 rounded-lg px-1 py-1.5 hover:bg-accent/40">
                              <Checkbox
                                className="mt-0.5"
                                checked={selectedSet.has(item.id)}
                                onCheckedChange={(value) => togglePermission(item.id, value === true)}
                              />
                              <span className="min-w-0">
                                <span className="block text-sm font-medium leading-snug">{item.name}</span>
                                <span className="block text-[11px] text-muted-foreground">{item.code}</span>
                              </span>
                            </label>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </li>
                );
              })}
            </ul>
            {filteredByModule.size === 0 ? (
              <p className="px-2 py-8 text-center text-sm text-muted-foreground">
                No permissions match your search.
              </p>
            ) : null}
          </div>

          <SheetFooter className="shrink-0 flex-row justify-end gap-2 border-t border-border/80 bg-card/90 px-5 py-4">
            {dirty ? (
              <p className="mr-auto self-center text-xs text-amber-400">Unsaved changes</p>
            ) : null}
            <Button type="button" variant="outline" disabled={saving || !dirty} onClick={discard}>
              Discard Changes
            </Button>
            <Button type="button" disabled={saving || !dirty || !role} onClick={requestSave}>
              {saving ? 'Saving…' : 'Save Access'}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={confirmClose}
        onOpenChange={setConfirmClose}
        title="Discard unsaved access changes?"
        description="You have unsaved permission changes for this role. Closing will discard them."
        confirmLabel="Discard"
        destructive
        onConfirm={() => {
          discard();
          onOpenChange(false);
        }}
      />

      <ConfirmDialog
        open={confirmSave}
        onOpenChange={setConfirmSave}
        title="Grant sensitive permissions?"
        description={
          <span>
            You are granting {newlySensitive.length} sensitive permission
            {newlySensitive.length === 1 ? '' : 's'} (security, payroll, audit, or access). Continue
            only if this role should have that access.
          </span>
        }
        confirmLabel="Save Access"
        onConfirm={persist}
      />
    </>
  );
}

function SummaryTile({
  tone,
  label,
  value,
  icon,
}: {
  tone: 'violet' | 'info' | 'success';
  label: string;
  value: string;
  icon?: ReactNode;
}) {
  const toneClass =
    tone === 'violet'
      ? 'border-violet-500/30 bg-violet-500/10 text-violet-800 dark:text-violet-200'
      : tone === 'info'
        ? 'border-sky-500/30 bg-sky-500/10 text-sky-800 dark:text-sky-200'
        : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200';
  return (
    <div className={cn('rounded-xl border px-2.5 py-2', toneClass)}>
      <p className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-wide opacity-80">
        {icon}
        {label}
      </p>
      <p className="mt-0.5 text-lg font-semibold tabular-nums text-foreground">{value}</p>
    </div>
  );
}
