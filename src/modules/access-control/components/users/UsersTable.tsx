import { createColumnHelper } from '@tanstack/react-table';
import {
  Eye,
  KeyRound,
  PauseCircle,
  PlayCircle,
  ShieldAlert,
  ShieldCheck,
  UserCog,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterSelect } from '@/components/common/FilterSelect';
import { PersonCell } from '@/components/common/PersonCell';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions, type RowAction } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { PERMISSIONS } from '@/permissions/permissions';

import {
  USER_STATUS_META,
  USER_STATUS_OPTIONS,
  type UserAction,
} from '../../constants/accessControl.constants';
import type { AccessRole, AccessUser } from '../../types/accessControl.types';

const column = createColumnHelper<AccessUser>();
const BADGE = 'h-5 px-2 text-[11px]';

interface UsersTableProps {
  users: AccessUser[];
  roles: readonly AccessRole[];
  onAction: (action: UserAction, user: AccessUser) => void;
}

export function UsersTable({ users, roles, onAction }: UsersTableProps) {
  const format = useFormatters();
  const [search, setSearch] = useState('');
  const [roleId, setRoleId] = useState<string>();
  const [status, setStatus] = useState<string>();

  const roleById = useMemo(() => new Map(roles.map((role) => [role.id, role])), [roles]);
  const roleOptions = useMemo(
    () => roles.map((role) => ({ value: role.id, label: role.name })),
    [roles],
  );

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return users.filter(
      (user) =>
        (!roleId || user.roleIds.includes(roleId)) &&
        (!status || user.status === status) &&
        (!needle ||
          user.fullName.toLowerCase().includes(needle) ||
          user.email.toLowerCase().includes(needle)),
    );
  }, [users, search, roleId, status]);

  const columns = useMemo(
    () => [
      column.accessor('fullName', {
        header: 'User',
        meta: { label: 'User' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <PersonCell
            name={original.fullName}
            avatarUrl={original.avatarUrl}
            subtitle={original.email}
            className="min-w-56"
          />
        ),
      }),
      column.accessor((user) => user.department ?? '', {
        id: 'department',
        header: 'Department',
        meta: { label: 'Department', cellClassName: 'text-[13px]' },
        cell: ({ row: { original } }) =>
          original.department ? (
            <div className="min-w-32">
              <p className="font-medium">{original.department}</p>
              <p className="text-xs text-muted-foreground">{original.designation}</p>
            </div>
          ) : (
            <span className="text-muted-foreground">Not assigned yet</span>
          ),
      }),
      column.display({
        id: 'roles',
        header: 'Roles',
        meta: { label: 'Roles' },
        cell: ({ row: { original } }) => (
          <div className="flex max-w-64 min-w-36 flex-wrap gap-1">
            {original.roleIds.map((id) => {
              const role = roleById.get(id);
              return (
                <StatusBadge
                  key={id}
                  tone={role?.builtIn === false ? 'violet' : 'primary'}
                  label={role?.name ?? id}
                  dot={false}
                  className={BADGE}
                />
              );
            })}
          </div>
        ),
      }),
      column.accessor('status', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => (
          <StatusBadge
            tone={USER_STATUS_META[getValue()].tone}
            label={USER_STATUS_META[getValue()].label}
          />
        ),
      }),
      column.accessor('mfaEnabled', {
        header: 'MFA',
        meta: { label: 'MFA', cellClassName: 'whitespace-nowrap text-[13px]' },
        cell: ({ getValue }) =>
          getValue() ? (
            <span className="inline-flex items-center gap-1.5 text-success">
              <ShieldCheck className="size-4" aria-hidden />
              Enabled
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-warning">
              <ShieldAlert className="size-4" aria-hidden />
              Not set up
            </span>
          ),
      }),
      column.accessor((user) => user.lastLoginAt ?? '', {
        id: 'lastLogin',
        header: 'Last sign-in',
        meta: { label: 'Last sign-in', cellClassName: 'whitespace-nowrap text-[13px]' },
        cell: ({ row: { original } }) =>
          original.lastLoginAt ? (
            format.dateTime(original.lastLoginAt)
          ) : (
            <span className="text-muted-foreground">
              {original.invitedAt ? `Invited ${format.date(original.invitedAt)}` : 'Never'}
            </span>
          ),
      }),
      column.display({
        id: 'actions',
        meta: { label: 'Actions', headerClassName: 'w-12' },
        enableHiding: false,
        cell: ({ row: { original } }) => {
          const actions: RowAction[] = [
            {
              label: 'View',
              icon: Eye,
              onSelect: () => onAction('VIEW', original),
              permission: PERMISSIONS.ACCESS.MANAGE_USERS,
            },
            {
              label: 'Change roles',
              icon: UserCog,
              onSelect: () => onAction('CHANGE_ROLES', original),
              permission: PERMISSIONS.ACCESS.MANAGE_USERS,
            },
          ];
          if (original.mfaEnabled) {
            actions.push({
              label: 'Reset MFA',
              icon: KeyRound,
              onSelect: () => onAction('RESET_MFA', original),
              permission: PERMISSIONS.ACCESS.MANAGE_USERS,
            });
          }
          if (original.status === 'SUSPENDED') {
            actions.push({
              label: 'Reactivate',
              icon: PlayCircle,
              onSelect: () => onAction('REACTIVATE', original),
              permission: PERMISSIONS.ACCESS.MANAGE_USERS,
            });
          } else {
            actions.push({
              label: 'Suspend',
              icon: PauseCircle,
              onSelect: () => onAction('SUSPEND', original),
              permission: PERMISSIONS.ACCESS.MANAGE_USERS,
              destructive: true,
            });
          }
          return <DataTableRowActions label={original.fullName} actions={actions} />;
        },
      }),
    ],
    [format, roleById, onAction],
  );

  return (
    <DataTable
      columns={columns}
      data={visible}
      getRowId={(user) => user.id}
      empty={
        <EmptyState
          icon={Users}
          title="No users match"
          description="Clear the search or filters."
        />
      }
      toolbar={(table) => (
        <DataTableToolbar
          table={table}
          search={<SearchInput onSearch={setSearch} placeholder="Search name or email" />}
          filters={
            <>
              <FilterSelect
                label="Roles"
                value={roleId}
                options={roleOptions}
                onChange={setRoleId}
              />
              <FilterSelect
                label="Statuses"
                value={status}
                options={USER_STATUS_OPTIONS}
                onChange={setStatus}
              />
            </>
          }
        />
      )}
    />
  );
}
