import type { Table } from '@tanstack/react-table';
import { FilterX, ListFilter } from 'lucide-react';
import { useId, useMemo, useState, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { useT } from '@/i18n/useTranslate';
import { cn } from '@/utils/cn';

import { DataTableColumnVisibility } from './DataTableColumnVisibility';
import { DataTableSort } from './DataTableSort';
import { DataTableViewToggle } from './DataTableViewToggle';
import { FilterRegistryContext, type RegisteredFilter } from './filterRegistry';
import { ACTIONS_COLUMN_ID } from './table.constants';

/**
 * Every control in a toolbar row is 36px tall. Pages pass their own buttons and layout switches,
 * so small or icon sizes are lifted here rather than in each page.
 */
const ROW_CONTROLS = cn(
  'flex flex-wrap items-center gap-2',
  '[&>[data-slot=button]]:h-9 [&>[data-size^=icon]]:w-9',
  '[&>[role=group]]:h-9 [&>[role=group]]:items-center',
);

interface DataTableToolbarProps<TData> {
  /** Adds the Columns menu; omit for non-table layouts such as a board. */
  table?: Table<TData>;
  search?: ReactNode;
  /** Shown in a row under the toolbar when the user opens Filter. */
  filters?: ReactNode;
  actions?: ReactNode;
  /** Replaces the table/grid switch, for pages with extra layouts (e.g. a board). */
  viewSwitch?: ReactNode;
}

export function DataTableToolbar<TData>({
  table,
  search,
  filters,
  actions,
  viewSwitch = <DataTableViewToggle />,
}: DataTableToolbarProps<TData>) {
  const panelId = useId();
  const t = useT();
  const [open, setOpen] = useState(false);
  const [registered, setRegistered] = useState<ReadonlyMap<string, RegisteredFilter>>(new Map());
  const [panelReset, setPanelReset] = useState<(() => void) | null>(null);

  const registry = useMemo(
    () => ({
      report: (id: string, filter: RegisteredFilter | null) =>
        setRegistered((previous) => {
          const next = new Map(previous);
          if (filter) next.set(id, filter);
          else next.delete(id);
          return next;
        }),
      setReset: (reset: (() => void) | null) => setPanelReset(() => reset),
    }),
    [],
  );

  const active = [...registered.values()].filter((entry) => entry.active);
  const applied = active.filter((entry) => entry.kind !== 'sort');
  const sorts = active.filter((entry) => entry.kind === 'sort');
  const sorted = (table?.getState().sorting.length ?? 0) > 0 || sorts.length > 0;
  const canSort =
    table
      ?.getAllLeafColumns()
      .some((column) => column.id !== ACTIONS_COLUMN_ID && column.getCanSort()) ?? false;
  const hasPanel = Boolean(filters) || canSort;
  const reset = () => {
    if (panelReset) panelReset();
    else applied.forEach((filter) => filter.clear());
    sorts.forEach((sort) => sort.clear());
    table?.resetSorting(true);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {search && (
          <div className={cn(ROW_CONTROLS, 'max-w-full min-w-fit flex-1 flex-nowrap')}>
            {search}
          </div>
        )}
        <div className={cn(ROW_CONTROLS, 'ml-auto')}>
          {hasPanel && (
            <Button
              variant="outline"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={() => setOpen((value) => !value)}
              className={cn(open && 'border-primary/50 bg-primary/5 text-primary')}
            >
              <ListFilter aria-hidden />
              {t('Filter')}
              {applied.length > 0 && (
                <span className="flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground tabular-nums">
                  {applied.length}
                  <span className="sr-only"> applied</span>
                </span>
              )}
            </Button>
          )}
          {actions}
          {table && <DataTableColumnVisibility table={table} />}
          {viewSwitch}
        </div>
      </div>
      {hasPanel && (
        <FilterRegistryContext.Provider value={registry}>
          <div
            id={panelId}
            hidden={!open}
            className={cn(
              ROW_CONTROLS,
              'border-t pt-3 [&_[data-slot=input]]:h-9 [&_[data-slot=select-trigger]]:h-9!',
            )}
          >
            {table && canSort && <DataTableSort table={table} />}
            {filters}
            {(applied.length > 0 || sorted) && (
              <Button variant="ghost" onClick={reset} className="ml-auto">
                <FilterX aria-hidden /> {t('Reset')}
              </Button>
            )}
          </div>
        </FilterRegistryContext.Provider>
      )}
    </div>
  );
}
