import { useMemo, useState } from 'react';

import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { PermissionItem } from '@/services/hrms/access';

import { moduleIcon, sortModules } from './accessModuleMeta';

type Props = {
  permissions: PermissionItem[];
  loading?: boolean;
  error?: unknown;
  onRetry?: () => void;
};

export default function AccessCataloguePanel({ permissions, loading, error, onRetry }: Props) {
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState<string>('all');

  const modules = useMemo(
    () => sortModules([...new Set(permissions.map((item) => item.module))]),
    [permissions],
  );

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return permissions.filter((item) => {
      if (moduleFilter !== 'all' && item.module !== moduleFilter) return false;
      if (!needle) return true;
      return `${item.code} ${item.name} ${item.module}`.toLowerCase().includes(needle);
    });
  }, [permissions, search, moduleFilter]);

  const visibleModules = useMemo(
    () => sortModules([...new Set(visible.map((item) => item.module))]),
    [visible],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[14rem] flex-1 space-y-1">
          <Label htmlFor="catalogue-search">Search catalogue</Label>
          <Input
            id="catalogue-search"
            value={search}
            placeholder="Name, code or module"
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="w-full max-w-[14rem] space-y-1">
          <Label>Module</Label>
          <Select value={moduleFilter} onValueChange={setModuleFilter}>
            <SelectTrigger>
              <SelectValue placeholder="All modules" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All modules</SelectItem>
              {modules.map((module) => (
                <SelectItem key={module} value={module}>
                  {module}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {loading ? <LoadingState variant="rows" /> : null}
      {error ? <ErrorState title="Could not load permissions" error={error} onRetry={onRetry} /> : null}

      {!loading && !error && permissions.length === 0 ? (
        <EmptyState title="No permissions" description="No permission codes are registered." />
      ) : null}

      {!loading && !error
        ? visibleModules.map((module) => {
            const items = visible.filter((item) => item.module === module);
            const Icon = moduleIcon(module);
            return (
              <section key={module} className="rounded-xl border border-border/80 bg-card/50 p-4">
                <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold tracking-normal">
                  <span className="flex size-7 items-center justify-center rounded-md bg-primary/12 text-primary">
                    <Icon className="size-3.5" />
                  </span>
                  {module}
                  <span className="text-xs font-normal text-muted-foreground">
                    ({items.length})
                  </span>
                </h2>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {items.map((item) => (
                    <li key={item.id} className="rounded-lg border border-border/50 bg-background/40 px-3 py-2">
                      <p className="text-sm font-medium">{item.name}</p>
                      <p className="text-xs text-muted-foreground">{item.code}</p>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })
        : null}

      {!loading && !error && permissions.length > 0 && visible.length === 0 ? (
        <EmptyState title="No matches" description="Try a different search or module filter." />
      ) : null}
    </div>
  );
}
