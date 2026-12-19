import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import { Lock } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterPanel } from '@/components/common/FilterPanel';
import { FilterSelect } from '@/components/common/FilterSelect';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { TableRowIconActions } from '@/components/common/EditDeleteIconButtons';
import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { accessApi, accessKeys, type UserDetail, type UserRow } from '@/services/hrms/access';
import { notify } from '@/services/notification/toast.service';
import { formatDay } from '@/roles/common/hrms/statusLabel';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import type { Option } from '@/types/common/common.types';

type UserForm = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  roleIds: string[];
  isActive: boolean;
};

type PasswordForm = { id: string; label: string; password: string; confirm: string };

const column = createColumnHelper<UserRow>();
const STATUS_OPTIONS: Option[] = [
  { value: 'Active', label: 'Active' },
  { value: 'Inactive', label: 'Inactive' },
];

/** Users tab body for the Access Control workspace (no page chrome). */
export default function AccessUsersPanel() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [roleId, setRoleId] = useState<string>();
  const [status, setStatus] = useState<string>();
  const [applied, setApplied] = useState({ searchTerm: '', roleId: '', status: '' });
  const [form, setForm] = useState<UserForm | null>(null);
  const [viewForm, setViewForm] = useState<UserForm | null>(null);
  const [password, setPassword] = useState<PasswordForm | null>(null);

  const lookups = useQuery({ queryKey: accessKeys.lookups, queryFn: accessApi.lookups });
  const list = useQuery({
    queryKey: accessKeys.users(applied),
    queryFn: () => accessApi.users({ ...applied, pageNumber: 1, pageSize: 100 }),
  });

  const roles = lookups.data?.roles ?? [];
  const roleOptions = useMemo(
    () => roles.map((role) => ({ value: role.id, label: role.name })),
    [roles],
  );
  const rows = list.data?.items ?? [];

  const save = useMutation({
    mutationFn: () => {
      if (!form) throw new Error('User is required.');
      return accessApi.saveUser(form.id, {
        firstName: form.firstName,
        lastName: form.lastName,
        phone: form.phone || undefined,
        roleIds: form.roleIds,
        isActive: form.isActive,
      });
    },
    onSuccess: async () => {
      notify.success('User updated');
      setForm(null);
      await queryClient.invalidateQueries({ queryKey: accessKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not save the user'),
  });

  const changePassword = useMutation({
    mutationFn: () => {
      if (!password) throw new Error('User is required.');
      return accessApi.password(password.id, {
        newPassword: password.password,
        confirmPassword: password.confirm,
      });
    },
    onSuccess: () => {
      notify.success('Password updated');
      setPassword(null);
    },
    onError: (error) => notify.error(error, 'Could not update the password'),
  });

  async function openUser(row: UserRow, mode: 'view' | 'edit') {
    try {
      const next = toForm(await accessApi.user(row.id));
      if (mode === 'view') setViewForm(next);
      else setForm(next);
    } catch (error) {
      notify.error(error, 'Could not load the user');
    }
  }

  const columns = useMemo(
    () => [
      column.accessor('fullName', {
        header: 'Name',
        meta: { label: 'Name' },
        enableHiding: false,
        cell: ({ row }) => (
          <span className="flex min-w-0 items-center gap-2">
            <PersonAvatar name={row.original.fullName || row.original.email} size="sm" />
            <span className="truncate font-medium">{row.original.fullName}</span>
          </span>
        ),
      }),
      column.accessor('email', { header: 'Email', meta: { label: 'Email' } }),
      column.accessor((row) => row.roleName || '—', {
        id: 'role',
        header: 'Role',
        meta: { label: 'Role' },
      }),
      column.accessor((row) => (row.isActive ? 'Active' : 'Inactive'), {
        id: 'status',
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ row: { original } }) => (
          <StatusBadge
            label={original.isActive ? 'Active' : 'Inactive'}
            tone={original.isActive ? 'success' : 'neutral'}
          />
        ),
      }),
      column.accessor('createdDate', {
        header: 'Created',
        meta: { label: 'Created' },
        cell: ({ getValue }) => formatDay(getValue()),
      }),
      column.display({
        id: 'actions',
        header: () => <span className="sr-only">Actions</span>,
        enableHiding: false,
        enableSorting: false,
        cell: ({ row: { original } }) => (
          <div className="flex justify-end items-center gap-1">
            <TableRowIconActions
              onView={() => void openUser(original, 'view')}
              onEdit={() => void openUser(original, 'edit')}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              title="Change password"
              aria-label={`Change password for ${original.fullName}`}
              onClick={(event) => {
                event.stopPropagation();
                setPassword({
                  id: original.id,
                  label: original.fullName || original.email,
                  password: '',
                  confirm: '',
                });
              }}
            >
              <Lock />
            </Button>
          </div>
        ),
      }),
    ],
    [],
  );

  const selectedRoles = useMemo(() => new Set(form?.roleIds ?? []), [form?.roleIds]);
  const filterCount = Number(Boolean(applied.roleId)) + Number(Boolean(applied.status));

  return (
    <div className="space-y-4">
      {list.isLoading ? <LoadingState variant="rows" /> : null}
      {list.isError ? (
        <ErrorState
          title="Could not load users"
          error={list.error}
          onRetry={() => void list.refetch()}
        />
      ) : null}
      {!list.isLoading && !list.isError ? (
        <DataTable
          columns={columns}
          data={rows}
          getRowId={(row) => row.id}
          empty={<EmptyState title="No users found" />}
          toolbar={(table) => (
            <DataTableToolbar
              table={table}
              search={
                <SearchInput
                  key={searchKey}
                  onSearch={setSearchTerm}
                  placeholder="Name or email"
                />
              }
              filters={
                <FilterPanel
                  activeCount={filterCount}
                  onReset={() => {
                    setSearchTerm('');
                    setSearchKey((key) => key + 1);
                    setRoleId(undefined);
                    setStatus(undefined);
                    setApplied({ searchTerm: '', roleId: '', status: '' });
                  }}
                >
                  <FilterSelect
                    label="Roles"
                    value={roleId}
                    options={roleOptions}
                    onChange={setRoleId}
                  />
                  <FilterSelect
                    label="Statuses"
                    value={status}
                    options={STATUS_OPTIONS}
                    onChange={setStatus}
                  />
                  <Button
                    type="button"
                    onClick={() =>
                      setApplied({
                        searchTerm,
                        roleId: roleId ?? '',
                        status: status ?? '',
                      })
                    }
                  >
                    Apply
                  </Button>
                </FilterPanel>
              }
            />
          )}
        />
      ) : null}

      <CompactFormSheet
        open={viewForm !== null}
        onOpenChange={(open) => !open && setViewForm(null)}
        title="User details"
        footer={
          viewForm ? (
            <Button type="button" variant="outline" onClick={() => setViewForm(null)}>
              Close
            </Button>
          ) : null
        }
      >
        {viewForm ? (
          <UserDetailsReadOnly form={viewForm} roles={roles} />
        ) : null}
      </CompactFormSheet>

      <CompactFormSheet
        open={form !== null}
        onOpenChange={(open) => !open && setForm(null)}
        title="Edit user"
        footer={
          form ? (
            <>
              <Button type="button" variant="outline" onClick={() => setForm(null)}>
                Cancel
              </Button>
              <Button type="button" disabled={save.isPending} onClick={() => save.mutate()}>
                Save Changes
              </Button>
            </>
          ) : null
        }
      >
          {form ? (
              <div className="grid gap-3">
                <div className="space-y-1">
                  <Label htmlFor="user-first-name">First name</Label>
                  <Input
                    id="user-first-name"
                    maxLength={100}
                    value={form.firstName}
                    onChange={(event) => setForm({ ...form, firstName: event.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="user-last-name">Last name</Label>
                  <Input
                    id="user-last-name"
                    maxLength={100}
                    value={form.lastName}
                    onChange={(event) => setForm({ ...form, lastName: event.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="user-email">Email</Label>
                  <Input id="user-email" value={form.email} readOnly />
                  <p className="text-xs text-muted-foreground">
                    Email cannot be changed after user creation.
                  </p>
                </div>
                <fieldset className="space-y-2">
                  <legend className="text-sm font-medium">Roles</legend>
                  {roles.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No roles available.</p>
                  ) : (
                    roles.map((role) => (
                      <label key={role.id} className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={selectedRoles.has(role.id)}
                          onChange={(event) => {
                            const next = new Set(form.roleIds);
                            if (event.target.checked) next.add(role.id);
                            else next.delete(role.id);
                            setForm({ ...form, roleIds: [...next] });
                          }}
                        />
                        {role.name}
                      </label>
                    ))
                  )}
                  <p className="text-xs text-muted-foreground">
                    Select one or more roles. Permissions are combined from all assigned roles.
                  </p>
                </fieldset>
                <div className="space-y-1">
                  <Label htmlFor="user-phone">Phone</Label>
                  <Input
                    id="user-phone"
                    maxLength={30}
                    value={form.phone}
                    onChange={(event) => setForm({ ...form, phone: event.target.value })}
                  />
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(event) => setForm({ ...form, isActive: event.target.checked })}
                  />
                  Active
                </label>
              </div>
          ) : null}
      </CompactFormSheet>

      <CompactFormSheet
        open={password !== null}
        onOpenChange={(open) => !open && setPassword(null)}
        title="Change password"
        description={
          password
            ? `Set a new password for ${password.label}. Must be at least 8 characters.`
            : undefined
        }
        footer={
          password ? (
            <>
              <Button type="button" variant="outline" onClick={() => setPassword(null)}>
                Cancel
              </Button>
              <Button
                type="button"
                disabled={changePassword.isPending}
                onClick={() => changePassword.mutate()}
              >
                Update password
              </Button>
            </>
          ) : null
        }
      >
          {password ? (
              <div className="grid gap-3">
                <div className="space-y-1">
                  <Label htmlFor="user-new-password">New password</Label>
                  <Input
                    id="user-new-password"
                    type="password"
                    autoComplete="new-password"
                    value={password.password}
                    onChange={(event) => setPassword({ ...password, password: event.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="user-confirm-password">Confirm password</Label>
                  <Input
                    id="user-confirm-password"
                    type="password"
                    autoComplete="new-password"
                    value={password.confirm}
                    onChange={(event) => setPassword({ ...password, confirm: event.target.value })}
                  />
                </div>
              </div>
          ) : null}
      </CompactFormSheet>
    </div>
  );
}

function UserDetailsReadOnly({
  form,
  roles,
}: {
  form: UserForm;
  roles: { id: string; name: string }[];
}) {
  const roleNames = form.roleIds
    .map((id) => roles.find((role) => role.id === id)?.name ?? id)
    .join(', ');
  return (
    <dl className="grid gap-3 text-sm">
      <div>
        <dt className="text-muted-foreground">Name</dt>
        <dd className="font-medium">
          {form.firstName} {form.lastName}
        </dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Email</dt>
        <dd>{form.email}</dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Phone</dt>
        <dd>{form.phone || '—'}</dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Roles</dt>
        <dd>{roleNames || '—'}</dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Status</dt>
        <dd>{form.isActive ? 'Active' : 'Inactive'}</dd>
      </div>
    </dl>
  );
}

function toForm(detail: UserDetail): UserForm {
  const roleIds = detail.roleIds?.length ? detail.roleIds : detail.roleId ? [detail.roleId] : [];
  return {
    id: detail.id,
    firstName: detail.firstName,
    lastName: detail.lastName,
    email: detail.email,
    phone: detail.phone ?? '',
    roleIds,
    isActive: detail.isActive,
  };
}
