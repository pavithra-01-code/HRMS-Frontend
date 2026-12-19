import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronRight, LayoutGrid, List, Lock, TriangleAlert } from 'lucide-react';
import { useState } from 'react';

import { ViewSwitch } from '@/components/common/ViewSwitch';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingState } from '@/components/feedback/LoadingState';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useCompanyModuleStates } from '@/hooks/modules/useModuleAccess';
import {
  countSubtabs,
  SCREEN_SUBTABS,
  subtabLabel,
  type ModuleSubtab,
} from '@/roles/companyModuleSubtabs';
import {
  COMPANY_MODULES,
  MODULE_AREAS,
  canSwitchScreens,
  moduleScreenGroups,
  type CompanyModuleMeta,
  type ModuleScreenGroup,
} from '@/roles/companyModules';
import {
  companyModuleKeys,
  companyModulesApi,
  type CompanyModuleState,
} from '@/services/hrms/companyModules';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';

const VISIBLE_SCREENS = 4;

type ModulesView = 'cards' | 'table';

const VIEW_OPTIONS = [
  { value: 'cards', label: 'Card view', icon: LayoutGrid },
  { value: 'table', label: 'Table view', icon: List },
] as const;

/** Display name for a saved switch key: a module, or a screen inside one (`time.my-leave`). */
function switchLabel(key: string) {
  const module = COMPANY_MODULES.find((item) => item.key === key);
  if (module) return module.label;
  const moduleKey = key.slice(0, key.indexOf('.'));
  return (
    moduleScreenGroups()[moduleKey]?.find((group) => group.id === key)?.label ??
    subtabLabel(key) ??
    key
  );
}

function changedLabel(state: CompanyModuleState | undefined) {
  if (!state?.modifiedDate) return 'Never changed';
  const when = new Date(state.modifiedDate).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  return state.modifiedByName ? `Changed by ${state.modifiedByName} · ${when}` : `Changed ${when}`;
}

/** Everything a view needs to show and switch one module. */
interface ModuleRowModel {
  module: CompanyModuleMeta;
  state: CompanyModuleState | undefined;
  enabled: boolean;
  locked: boolean;
  /** One entry per menu name: HR, manager and team-lead screens share a switch. */
  groups: readonly ModuleScreenGroup[];
  /** A single-screen module is switched by the module switch itself. */
  screenSwitches: boolean;
  offScreens: number;
  subtabCount: number;
}

function StatusBadge({ row }: { row: ModuleRowModel }) {
  if (row.locked) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs whitespace-nowrap text-muted-foreground">
        <Lock className="size-3" aria-hidden /> Always on
      </span>
    );
  }
  return (
    <span
      className={cn(
        'rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        row.enabled ? 'bg-success/12 text-success' : 'bg-muted text-muted-foreground',
      )}
    >
      {row.enabled ? 'On' : 'Off'}
      {row.enabled &&
        row.offScreens > 0 &&
        ` · ${row.offScreens} screen${row.offScreens === 1 ? '' : 's'} off`}
    </span>
  );
}

function ModuleIcon({ row, size = 'md' }: { row: ModuleRowModel; size?: 'sm' | 'md' }) {
  const Icon = row.module.icon;
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center rounded-lg',
        size === 'sm' ? 'size-8' : 'size-10',
        row.enabled ? 'bg-primary/12 text-primary' : 'bg-muted text-muted-foreground',
      )}
    >
      <Icon className={size === 'sm' ? 'size-4' : 'size-5'} aria-hidden />
    </span>
  );
}

/**
 * A screen's in-page sub-tabs, each with its own switch where the page supports one.
 * Switching a sub-tab off also hides the sub-tabs under it.
 */
function SubtabTree({
  items,
  visible,
  canSwitch,
  isOn,
  busyKey,
  onToggle,
}: {
  items: readonly ModuleSubtab[];
  /** The tab (or sub-tab) above is on and shown. */
  visible: boolean;
  canSwitch: boolean;
  isOn: (id: string) => boolean;
  busyKey: string | undefined;
  onToggle: (id: string, next: boolean) => void;
}) {
  return (
    <ul className="space-y-0.5 border-l border-border/70 pl-3">
      {items.map((item) => {
        const on = item.id ? isOn(item.id) : true;
        const shown = visible && on;
        return (
          <li key={item.id ?? item.label}>
            <div className="flex min-h-7 items-center justify-between gap-3 rounded-md pr-1 hover:bg-muted/40">
              <span
                className={cn(
                  'flex min-w-0 items-center gap-1.5 text-[13px]',
                  shown ? 'text-foreground/85' : 'text-muted-foreground/60',
                )}
              >
                <ChevronRight className="size-3 shrink-0 opacity-60" aria-hidden />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id ? (
                <span className="flex shrink-0 items-center gap-2">
                  {!on && <span className="text-[11px] text-muted-foreground">Off</span>}
                  <Switch
                    size="sm"
                    checked={on}
                    disabled={!canSwitch || !visible || busyKey === item.id}
                    title={visible ? undefined : 'Turn the tab above on to change this'}
                    aria-label={`${item.label} sub-tab`}
                    onCheckedChange={(next) => item.id && onToggle(item.id, next)}
                  />
                </span>
              ) : null}
            </div>
            {item.children?.length ? (
              <div className="mt-0.5 ml-1.5">
                <SubtabTree
                  items={item.children}
                  visible={shown}
                  canSwitch={canSwitch}
                  isOn={isOn}
                  busyKey={busyKey}
                  onToggle={onToggle}
                />
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
/**
 * Access Control → Modules: switch whole sidebar modules, or single screens inside a module, off
 * and back on for this company. Card view for an overview; table view lists every module and opens
 * its tabs and sub-tabs in a drawer.
 */
export default function AccessModulesPanel({ canManage }: { canManage: boolean }) {
  const queryClient = useQueryClient();
  const states = useCompanyModuleStates();
  const [confirmOff, setConfirmOff] = useState<CompanyModuleMeta | null>(null);
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const [view, setView] = useState<ModulesView>('cards');
  const [openKey, setOpenKey] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: ({ key, isEnabled }: { key: string; isEnabled: boolean }) =>
      companyModulesApi.save(key, isEnabled),
    onSuccess: async (saved) => {
      const label = switchLabel(saved.key);
      notify.success(saved.isEnabled ? `${label} is on` : `${label} is off`);
      setConfirmOff(null);
      // The sidebar, search and page guard all read this query, so they update right away.
      await queryClient.invalidateQueries({ queryKey: companyModuleKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not save the change'),
  });

  if (states.isLoading) return <LoadingState variant="rows" />;
  if (states.isError)
    return (
      <ErrorState
        title="Could not load modules"
        error={states.error}
        onRetry={() => void states.refetch()}
      />
    );

  const byKey = new Map((states.data ?? []).map((state) => [state.key, state]));
  const isOn = (key: string) => byKey.get(key)?.isEnabled ?? true;

  const rowOf = (module: CompanyModuleMeta): ModuleRowModel => {
    const state = byKey.get(module.key);
    const groups = moduleScreenGroups()[module.key] ?? [];
    return {
      module,
      state,
      enabled: state?.isEnabled ?? true,
      locked: Boolean(module.locked) || state?.canDisable === false,
      groups,
      screenSwitches: canSwitchScreens(module.key) && groups.length > 1,
      offScreens: groups.filter((group) => !isOn(group.id)).length,
      subtabCount: groups.reduce((sum, group) => sum + countSubtabs(SCREEN_SUBTABS[group.id]), 0),
    };
  };

  const busyKey = save.isPending ? save.variables?.key : undefined;

  const moduleSwitch = (row: ModuleRowModel) => (
    <Switch
      checked={row.enabled}
      disabled={!canManage || row.locked || busyKey === row.module.key}
      aria-label={`${row.module.label} module`}
      onCheckedChange={(next) => {
        if (next) save.mutate({ key: row.module.key, isEnabled: true });
        else setConfirmOff(row.module);
      }}
    />
  );

  const screenSwitch = (row: ModuleRowModel, group: ModuleScreenGroup) => (
    <Switch
      size="sm"
      checked={isOn(group.id)}
      disabled={!canManage || !row.enabled || busyKey === group.id}
      title={row.enabled ? undefined : `Turn ${row.module.label} on to change its screens`}
      aria-label={`${group.label} screen in ${row.module.label}`}
      onCheckedChange={(next) => save.mutate({ key: group.id, isEnabled: next })}
    />
  );

  const openRow = openKey
    ? COMPANY_MODULES.filter((module) => module.key === openKey).map(rowOf)[0]
    : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-3xl text-sm text-muted-foreground">
          Turn off modules, or single screens inside a module, that your company does not use. They
          disappear from the menu, tabs and search for everyone. Nothing is deleted, and you can
          turn them back on at any time.
          {!canManage && ' Only a Super Admin can change these switches.'}
        </p>
        <ViewSwitch label="Modules layout" options={VIEW_OPTIONS} value={view} onChange={setView} />
      </div>

      {view === 'table' ? (
        <div className="overflow-hidden rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Module</TableHead>
                <TableHead>Area</TableHead>
                <TableHead className="text-right">Tabs</TableHead>
                <TableHead className="text-right">Sub-tabs</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Last change</TableHead>
                <TableHead className="w-16 text-right">On / Off</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {COMPANY_MODULES.map((module) => {
                const row = rowOf(module);
                return (
                  <TableRow
                    key={module.key}
                    tabIndex={0}
                    aria-label={`Open ${module.label} tabs`}
                    className={cn('cursor-pointer', !row.enabled && 'opacity-75')}
                    onClick={() => setOpenKey(module.key)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        setOpenKey(module.key);
                      }
                    }}
                  >
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <ModuleIcon row={row} size="sm" />
                        <div className="min-w-0">
                          <p className="font-medium">{module.label}</p>
                          <p className="max-w-sm truncate text-xs text-muted-foreground">
                            {module.description}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {module.area}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {row.groups.length}
                      {row.offScreens > 0 && (
                        <span className="ml-1 text-xs text-muted-foreground">
                          ({row.offScreens} off)
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground tabular-nums">
                      {row.subtabCount || '—'}
                    </TableCell>
                    <TableCell>
                      <StatusBadge row={row} />
                    </TableCell>
                    <TableCell className="text-xs whitespace-nowrap text-muted-foreground">
                      {changedLabel(row.state)}
                    </TableCell>
                    <TableCell className="text-right" onClick={(event) => event.stopPropagation()}>
                      {moduleSwitch(row)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      ) : (
        MODULE_AREAS.map((area) => {
          const areaModules = COMPANY_MODULES.filter((module) => module.area === area);
          if (areaModules.length === 0) return null;
          const offCount = areaModules.filter((module) => !isOn(module.key)).length;
          return (
            <section key={area} className="space-y-3">
              <h2 className="flex items-baseline gap-2 text-sm font-semibold">
                {area}
                <span className="text-xs font-normal text-muted-foreground">
                  {areaModules.length} module{areaModules.length === 1 ? '' : 's'}
                  {offCount > 0 && ` · ${offCount} off`}
                </span>
              </h2>
              <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {areaModules.map((module) => {
                  const row = rowOf(module);
                  const showAll = expanded.has(module.key);
                  const shown = showAll ? row.groups : row.groups.slice(0, VISIBLE_SCREENS);
                  return (
                    <li
                      key={module.key}
                      className={cn(
                        'flex flex-col gap-3 rounded-xl border bg-card p-4 transition-opacity',
                        !row.enabled && 'border-dashed opacity-75',
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <ModuleIcon row={row} />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-semibold">{module.label}</h3>
                            <StatusBadge row={row} />
                          </div>
                          <p className="mt-1 text-sm leading-snug text-muted-foreground">
                            {module.description}
                          </p>
                        </div>
                        {moduleSwitch(row)}
                      </div>

                      {row.groups.length > 0 && (
                        <div className="space-y-1.5">
                          <ul
                            className="divide-y rounded-lg border"
                            aria-label={`${module.label} screens`}
                          >
                            {shown.map((group) => {
                              const screenOn = isOn(group.id);
                              return (
                                <li
                                  key={group.id}
                                  className="flex items-center justify-between gap-3 px-3 py-1.5"
                                >
                                  <span
                                    className={cn(
                                      'min-w-0 truncate text-sm',
                                      !(row.enabled && screenOn) && 'text-muted-foreground',
                                    )}
                                  >
                                    {group.label}
                                  </span>
                                  {row.screenSwitches && (
                                    <span className="flex shrink-0 items-center gap-2">
                                      {!screenOn && (
                                        <span className="text-xs text-muted-foreground">Off</span>
                                      )}
                                      {screenSwitch(row, group)}
                                    </span>
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            {row.groups.length > VISIBLE_SCREENS ? (
                              <button
                                type="button"
                                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                                aria-expanded={showAll}
                                onClick={() =>
                                  setExpanded((current) => {
                                    const next = new Set(current);
                                    if (next.has(module.key)) next.delete(module.key);
                                    else next.add(module.key);
                                    return next;
                                  })
                                }
                              >
                                {showAll ? 'Show fewer' : `Show all ${row.groups.length} screens`}
                                <ChevronDown
                                  className={cn(
                                    'size-3.5 transition-transform',
                                    showAll && 'rotate-180',
                                  )}
                                  aria-hidden
                                />
                              </button>
                            ) : (
                              <span />
                            )}
                            <button
                              type="button"
                              className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                              onClick={() => setOpenKey(module.key)}
                            >
                              Tabs & sub-tabs
                              <ChevronRight className="size-3.5" aria-hidden />
                            </button>
                          </div>
                        </div>
                      )}
                      <p className="mt-auto border-t pt-2 text-xs text-muted-foreground">
                        {changedLabel(row.state)}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })
      )}

      <Sheet open={openRow !== undefined} onOpenChange={(open) => !open && setOpenKey(null)}>
        <SheetContent side="right" className="w-full sm:max-w-xl">
          {openRow ? (
            <>
              <SheetHeader>
                <div className="flex items-start gap-3">
                  <ModuleIcon row={openRow} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <SheetTitle>{openRow.module.label}</SheetTitle>
                      <StatusBadge row={openRow} />
                    </div>
                    <SheetDescription className="mt-1">
                      {openRow.module.area} · {openRow.module.description}
                    </SheetDescription>
                  </div>
                </div>
              </SheetHeader>
              <SheetBody>
                <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted/30 px-4 py-3">
                  <div>
                    <p className="text-sm font-medium">Module</p>
                    <p className="text-xs text-muted-foreground">
                      {openRow.locked
                        ? 'This module is always on.'
                        : 'Turns every tab below on or off together.'}
                    </p>
                  </div>
                  {moduleSwitch(openRow)}
                </div>

                {openRow.module.offWarning ? (
                  <p className="flex gap-2 rounded-lg border border-warning/40 bg-warning/10 p-3 text-xs">
                    <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden />
                    <span>{openRow.module.offWarning}</span>
                  </p>
                ) : null}

                <div>
                  <h3 className="text-sm font-semibold">
                    Tabs
                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                      {openRow.groups.length}
                      {openRow.subtabCount > 0 && ` · ${openRow.subtabCount} sub-tabs`}
                    </span>
                  </h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {openRow.screenSwitches
                      ? 'Switch a tab or sub-tab off to hide it for everyone. Turning one off also hides what is under it.'
                      : 'Switch a sub-tab off to hide it for everyone. Turning one off also hides what is under it.'}
                  </p>
                </div>

                {[...new Set(openRow.groups.map((group) => group.section ?? ''))].map((section) => (
                  <div key={section || 'tabs'} className="space-y-2">
                    {section ? (
                      <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                        {section}
                      </p>
                    ) : null}
                    <ul className="divide-y rounded-lg border">
                      {openRow.groups
                        .filter((group) => (group.section ?? '') === section)
                        .map((group) => {
                          const screenOn = isOn(group.id);
                          const visible = openRow.enabled && screenOn;
                          const subtabs = SCREEN_SUBTABS[group.id];
                          return (
                            <li key={group.id} className="space-y-2 px-4 py-3">
                              <div className="flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                  <p
                                    className={cn(
                                      'truncate text-sm font-medium',
                                      !visible && 'text-muted-foreground',
                                    )}
                                  >
                                    {group.label}
                                  </p>
                                  {subtabs?.length ? (
                                    <p className="text-xs text-muted-foreground">
                                      {countSubtabs(subtabs)} sub-tabs
                                    </p>
                                  ) : null}
                                </div>
                                {openRow.screenSwitches ? (
                                  <span className="flex shrink-0 items-center gap-2">
                                    {!screenOn && (
                                      <span className="text-xs text-muted-foreground">Off</span>
                                    )}
                                    {screenSwitch(openRow, group)}
                                  </span>
                                ) : null}
                              </div>
                              {subtabs?.length ? (
                                <SubtabTree
                                  items={subtabs}
                                  visible={visible}
                                  canSwitch={canManage}
                                  isOn={isOn}
                                  busyKey={busyKey}
                                  onToggle={(id, next) => save.mutate({ key: id, isEnabled: next })}
                                />
                              ) : null}
                            </li>
                          );
                        })}
                    </ul>
                  </div>
                ))}
              </SheetBody>
              <SheetFooter className="text-xs text-muted-foreground">
                {changedLabel(openRow.state)}
              </SheetFooter>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      <AlertDialog open={confirmOff !== null} onOpenChange={(open) => !open && setConfirmOff(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Turn off {confirmOff?.label}?</AlertDialogTitle>
            <AlertDialogDescription>
              Its screens disappear from the menu and search for everyone in this company. Data is
              kept, and you can turn it back on anytime.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {confirmOff?.offWarning && (
            <p className="flex gap-2 rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm">
              <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
              <span>{confirmOff.offWarning}</span>
            </p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={save.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={save.isPending}
              onClick={(event) => {
                // Keep the dialog open until the save finishes; onSuccess closes it.
                event.preventDefault();
                if (confirmOff) save.mutate({ key: confirmOff.key, isEnabled: false });
              }}
            >
              Turn off
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
