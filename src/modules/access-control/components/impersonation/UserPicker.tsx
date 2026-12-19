import { UserSearch } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterSelect } from '@/components/common/FilterSelect';
import { PersonCell } from '@/components/common/PersonCell';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/utils/cn';

import type { ImpersonationTarget } from '../../types/impersonation.types';

interface UserPickerProps {
  targets: readonly ImpersonationTarget[];
  selectedId: string | undefined;
  onSelect: (target: ImpersonationTarget) => void;
}

export function UserPicker({ targets, selectedId, onSelect }: UserPickerProps) {
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState<string>();

  const departments = useMemo(
    () =>
      [...new Set(targets.flatMap((target) => (target.department ? [target.department] : [])))]
        .sort()
        .map((name) => ({ value: name, label: name })),
    [targets],
  );

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return targets.filter(
      (target) =>
        (!department || target.department === department) &&
        (!needle ||
          target.fullName.toLowerCase().includes(needle) ||
          target.email.toLowerCase().includes(needle) ||
          (target.designation ?? '').toLowerCase().includes(needle)),
    );
  }, [targets, search, department]);

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <CardHeader className="gap-3 border-b py-4">
        <div>
          <CardTitle>Find a user</CardTitle>
          <CardDescription>
            Active employees only. Super Admins cannot be impersonated.
          </CardDescription>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <SearchInput
            onSearch={setSearch}
            placeholder="Search name, email or role"
            className="sm:max-w-none"
          />
          <FilterSelect
            label="Departments"
            value={department}
            options={departments}
            onChange={setDepartment}
          />
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {visible.length ? (
          <ul className="max-h-[26rem] divide-y overflow-y-auto" aria-label="Users">
            {visible.map((target) => {
              const selected = target.id === selectedId;
              return (
                <li key={target.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(target)}
                    aria-current={selected || undefined}
                    className={cn(
                      'flex w-full items-center justify-between gap-3 border-l-2 border-transparent px-4 py-2.5 text-left transition-colors hover:bg-muted/50',
                      selected && 'border-l-primary bg-primary/5 hover:bg-primary/5',
                    )}
                  >
                    <PersonCell
                      name={target.fullName}
                      avatarUrl={target.avatarUrl}
                      subtitle={[target.designation, target.department].filter(Boolean).join(' · ')}
                      size="sm"
                    />
                    <StatusBadge
                      tone="primary"
                      label={target.roleName}
                      dot={false}
                      className="h-5 shrink-0 px-2 text-[11px]"
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState
            icon={UserSearch}
            title="No users match"
            description="Clear the search or department filter."
          />
        )}
      </CardContent>
    </Card>
  );
}
