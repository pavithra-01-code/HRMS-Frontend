import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { SearchInput } from '@/components/common/SearchInput';
import { LoadingState } from '@/components/feedback/LoadingState';
import { DataTableViewToggle } from '@/components/tables/DataTableViewToggle';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import { useUiStore } from '@/stores/ui/ui.store';
import { cn } from '@/utils/cn';

export type DrawerPersonRow = {
  id: string;
  name: string;
  meta?: string;
  badge?: string;
  badgeClassName?: string;
};

export type DrawerStatRow = {
  id: string;
  label: string;
  value: string;
  hint?: string;
  onClick?: () => void;
  /** When set, card/row navigates via react-router Link. */
  href?: string;
};

/** Toolbar row: optional search + shared Cards/Table toggle (ui.store.tableView). */
export function DrawerToolbar({
  onSearch,
  placeholder = 'Search…',
  showSearch = true,
  showViewToggle = true,
  end,
}: {
  onSearch?: (value: string) => void;
  placeholder?: string;
  showSearch?: boolean;
  showViewToggle?: boolean;
  end?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-6 py-3">
      {showSearch && onSearch ? (
        <SearchInput
          onSearch={onSearch}
          placeholder={placeholder}
          className="min-w-[12rem] flex-1 max-w-xl"
          inputClassName="h-9 text-sm"
        />
      ) : (
        <div className="min-w-0 flex-1" />
      )}
      <div className="ml-auto flex shrink-0 items-center gap-2">
        {end}
        {showViewToggle ? <DataTableViewToggle /> : null}
      </div>
    </div>
  );
}

export function DrawerSearch({
  onSearch,
  placeholder = 'Search…',
  showViewToggle = true,
}: {
  onSearch: (value: string) => void;
  placeholder?: string;
  showViewToggle?: boolean;
}) {
  return (
    <DrawerToolbar
      onSearch={onSearch}
      placeholder={placeholder}
      showSearch
      showViewToggle={showViewToggle}
    />
  );
}

export function DrawerScroll({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('min-h-0 flex-1 overflow-y-auto px-6 py-3', className)}>{children}</div>
  );
}

export function DrawerEmpty({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-1 px-4 py-16 text-center">
      <p className="text-sm font-medium text-foreground">{title}</p>
      {hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function DrawerLoading() {
  return (
    <div className="px-1 py-4">
      <LoadingState rows={8} />
    </div>
  );
}

function PersonStatusBadge({
  badge,
  badgeClassName,
}: {
  badge?: string;
  badgeClassName?: string;
}) {
  if (!badge) return null;
  return (
    <span
      className={cn(
        'shrink-0 rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground',
        badgeClassName,
      )}
    >
      {badge}
    </span>
  );
}

function DrawerPersonGrid({ rows }: { rows: DrawerPersonRow[] }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
      {rows.map((row) => (
        <li
          key={row.id}
          className="flex items-center gap-3 rounded-xl border border-border/70 bg-card px-3 py-2.5 hover:border-primary/30 hover:bg-muted/40"
        >
          <PersonAvatar name={row.name} size="sm" previewable={false} className="size-9 text-xs" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium leading-tight">{row.name}</p>
            {row.meta ? (
              <p className="mt-0.5 truncate text-xs text-muted-foreground">{row.meta}</p>
            ) : null}
          </div>
          <PersonStatusBadge badge={row.badge} badgeClassName={row.badgeClassName} />
        </li>
      ))}
    </ul>
  );
}

function DrawerPersonTable({ rows }: { rows: DrawerPersonRow[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Person</TableHead>
          <TableHead>Details</TableHead>
          <TableHead className="w-[9rem]">Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.id}>
            <TableCell>
              <div className="flex min-w-0 items-center gap-2.5">
                <PersonAvatar
                  name={row.name}
                  size="sm"
                  previewable={false}
                  className="size-8 shrink-0 text-xs"
                />
                <span className="truncate font-medium">{row.name}</span>
              </div>
            </TableCell>
            <TableCell className="max-w-[28rem] truncate text-muted-foreground">
              {row.meta || '—'}
            </TableCell>
            <TableCell>
              <PersonStatusBadge badge={row.badge} badgeClassName={row.badgeClassName} />
              {!row.badge ? <span className="text-muted-foreground">—</span> : null}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** Person results: respects global Cards/Table preference. */
export function DrawerPersonList({
  rows,
  emptyTitle = 'No people found',
  emptyHint,
}: {
  rows: DrawerPersonRow[];
  emptyTitle?: string;
  emptyHint?: string;
}) {
  const view = useUiStore((state) => state.tableView);
  if (rows.length === 0) return <DrawerEmpty title={emptyTitle} hint={emptyHint} />;
  return view === 'table' ? <DrawerPersonTable rows={rows} /> : <DrawerPersonGrid rows={rows} />;
}

const statCardClass =
  'flex w-full items-center gap-3 rounded-xl border border-border/70 bg-card px-3 py-3 text-left hover:border-primary/30 hover:bg-muted/40 outline-none focus-visible:ring-2 focus-visible:ring-ring';

function DrawerStatGrid({ rows }: { rows: DrawerStatRow[] }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
      {rows.map((row) => {
        const inner = (
          <>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium leading-tight">{row.label}</p>
              {row.hint ? (
                <p className="mt-0.5 truncate text-xs text-muted-foreground">{row.hint}</p>
              ) : null}
            </div>
            <span className="shrink-0 text-base font-semibold tabular-nums">{row.value}</span>
          </>
        );
        return (
          <li key={row.id}>
            {row.href ? (
              <Link to={row.href} onClick={row.onClick} className={statCardClass}>
                {inner}
              </Link>
            ) : row.onClick ? (
              <button type="button" onClick={row.onClick} className={statCardClass}>
                {inner}
              </button>
            ) : (
              <div className="flex items-center gap-3 rounded-xl border border-border/70 px-3 py-3">
                {inner}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function DrawerStatTable({ rows }: { rows: DrawerStatRow[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Item</TableHead>
          <TableHead>Details</TableHead>
          <TableHead className="w-[8rem] text-right">Value</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => {
          const cells = (
            <>
              <TableCell className="font-medium">
                {row.href ? (
                  <Link to={row.href} onClick={row.onClick} className="hover:underline">
                    {row.label}
                  </Link>
                ) : (
                  row.label
                )}
              </TableCell>
              <TableCell className="max-w-[28rem] truncate text-muted-foreground">
                {row.hint || '—'}
              </TableCell>
              <TableCell className="text-right tabular-nums font-semibold">{row.value}</TableCell>
            </>
          );
          return (
            <TableRow
              key={row.id}
              className={row.onClick && !row.href ? 'cursor-pointer' : undefined}
              onClick={row.href ? undefined : row.onClick}
            >
              {cells}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

/** Label/value cards or table — same global Cards/Table preference. */
export function DrawerStatList({ rows }: { rows: DrawerStatRow[] }) {
  const view = useUiStore((state) => state.tableView);
  if (rows.length === 0) return <DrawerEmpty title="Nothing to show" />;
  return view === 'table' ? <DrawerStatTable rows={rows} /> : <DrawerStatGrid rows={rows} />;
}
