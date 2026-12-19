import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import {
  MoreHorizontal,
  Plus,
  Search,
  Settings2,
  Shield,
  Users as UsersIcon,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';

import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { AdminPage } from '@/roles/hr-admin/addons/kit';
import {
  accessApi,
  accessKeys,
  type RoleMatrixItem,
} from '@/services/hrms/access';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';

import { ROLES } from '@/constants/role.constants';
import { usePermissionStore } from '@/stores/permission/permission.store';

import { AccessConfigurationDrawer } from './AccessConfigurationDrawer';
import AccessModulesPanel from './AccessModulesPanel';
import { roleIcon } from './accessModuleMeta';
import AccessUsersPanel from './AccessUsersPanel';

export type AccessWorkspaceTab = 'roles' | 'users' | 'modules';

type Props = {
  initialTab?: AccessWorkspaceTab;
};

const column = createColumnHelper<RoleMatrixItem>();

export default function AccessControlWorkspace({ initialTab = 'roles' }: Props) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isSuperAdmin = usePermissionStore((state) => state.roles.includes(ROLES.SUPER_ADMIN));
  const [tab, setTab] = useState<AccessWorkspaceTab>(initialTab);
  const [roleSearch, setRoleSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);
  const [configRoleId, setConfigRoleId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [copyFromRoleId, setCopyFromRoleId] = useState<string>('NONE');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const matrix = useQuery({
    queryKey: accessKeys.matrix,
    queryFn: accessApi.matrix,
  });

  const roles = matrix.data?.roles ?? [];
  const permissions = matrix.data?.permissions ?? [];

  const filteredRoles = useMemo(() => {
    const needle = roleSearch.trim().toLowerCase();
    return roles.filter((role) => {
      if (statusFilter === 'active' && !role.isActive) return false;
      if (statusFilter === 'inactive' && role.isActive) return false;
      if (!needle) return true;
      return `${role.name} ${role.description ?? ''}`.toLowerCase().includes(needle);
    });
  }, [roles, roleSearch, statusFilter]);

  const pageCount = Math.max(1, Math.ceil(filteredRoles.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const pageRows = filteredRoles.slice((safePage - 1) * pageSize, safePage * pageSize);

  useEffect(() => {
    setPage(1);
  }, [roleSearch, statusFilter, pageSize]);

  const configRole = roles.find((role) => role.id === configRoleId) ?? null;

  const savePermissions = useMutation({
    mutationFn: ({ id, permissionIds }: { id: string; permissionIds: string[] }) =>
      accessApi.savePermissions(id, permissionIds),
    onSuccess: async () => {
      notify.success('Role permissions updated');
      await queryClient.invalidateQueries({ queryKey: accessKeys.matrix });
    },
    onError: (error) => notify.error(error, 'Could not save permissions'),
  });

  const createRole = useMutation({
    mutationFn: () =>
      accessApi.createRole({
        name: newName.trim(),
        description: newDescription.trim() || undefined,
        permissionIds: [],
        copyFromRoleId: copyFromRoleId === 'NONE' ? undefined : copyFromRoleId,
      }),
    onSuccess: async (role) => {
      notify.success('Role created');
      setCreating(false);
      setNewName('');
      setNewDescription('');
      setCopyFromRoleId('NONE');
      await queryClient.invalidateQueries({ queryKey: accessKeys.all });
      setSelectedRoleId(role.id);
      setConfigRoleId(role.id);
    },
    onError: (error) => notify.error(error, 'Could not create the role'),
  });

  function switchTab(next: AccessWorkspaceTab) {
    setTab(next);
    const path =
      next === 'users'
        ? '/ops/access/users'
        : next === 'modules'
          ? '/ops/access/modules'
          : '/ops/access/roles';
    navigate(path, { replace: true });
  }

  const columns = useMemo(
    () => [
      column.display({
        id: 'index',
        header: '#',
        cell: ({ row }) => (
          <span className="tabular-nums text-muted-foreground">
            {(safePage - 1) * pageSize + row.index + 1}
          </span>
        ),
        meta: { label: '#', cellClassName: 'w-10' },
      }),
      column.accessor('name', {
        header: 'Role Name',
        cell: ({ row }) => {
          const Icon = roleIcon(row.original.name);
          return (
            <span className="flex min-w-0 items-center gap-2.5">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
                <Icon className="size-3.5" />
              </span>
              <span className="min-w-0">
                <span className="block truncate font-medium">{row.original.name}</span>
                {row.original.isSystem ? (
                  <span className="text-[11px] text-muted-foreground">System</span>
                ) : null}
              </span>
            </span>
          );
        },
      }),
      column.accessor((row) => row.description ?? '', {
        id: 'description',
        header: 'Description',
        cell: ({ getValue }) => (
          <span className="line-clamp-2 max-w-[18rem] text-sm text-muted-foreground">
            {getValue() || '—'}
          </span>
        ),
      }),
      column.accessor((row) => row.assignedUserCount ?? 0, {
        id: 'assignedUsers',
        header: 'Assigned Users',
        cell: ({ getValue }) => (
          <span className="inline-flex items-center gap-1.5 text-sm tabular-nums">
            <UsersIcon className="size-3.5 text-muted-foreground" />
            {getValue()}
          </span>
        ),
      }),
      column.accessor('isActive', {
        header: 'Status',
        cell: ({ getValue }) => (
          <StatusBadge
            label={getValue() ? 'Active' : 'Inactive'}
            tone={getValue() ? 'success' : 'neutral'}
          />
        ),
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8 text-primary hover:bg-primary/12 hover:text-primary"
                  onClick={(event) => {
                    event.stopPropagation();
                    setSelectedRoleId(row.original.id);
                    setConfigRoleId(row.original.id);
                  }}
                >
                  <Settings2 className="size-4" />
                  <span className="sr-only">Access Configuration</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>Access Configuration</TooltipContent>
            </Tooltip>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8"
                  onClick={(event) => event.stopPropagation()}
                >
                  <MoreHorizontal className="size-4" />
                  <span className="sr-only">More actions</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  onClick={() => {
                    setSelectedRoleId(row.original.id);
                    setConfigRoleId(row.original.id);
                  }}
                >
                  Configure Access
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    switchTab('users');
                  }}
                >
                  View Assigned Users
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ),
      }),
    ],
    [pageSize, safePage],
  );

  return (
    <AdminPage
      title="Access Control"
      description="Manage roles, permissions and user accounts for your company."
    >
      <Tabs value={tab} onValueChange={(value) => switchTab(value as AccessWorkspaceTab)}>
        <TabsList className="mb-4 h-auto flex-wrap justify-start gap-1 bg-transparent p-0">
          <TabsTrigger
            value="roles"
            className="rounded-lg border border-transparent px-4 py-2 data-[state=active]:border-primary/40 data-[state=active]:bg-primary/12 data-[state=active]:text-primary"
          >
            Roles & Permissions
          </TabsTrigger>
          <TabsTrigger
            value="users"
            className="rounded-lg border border-transparent px-4 py-2 data-[state=active]:border-primary/40 data-[state=active]:bg-primary/12 data-[state=active]:text-primary"
          >
            Users
          </TabsTrigger>
          <TabsTrigger
            value="modules"
            className="rounded-lg border border-transparent px-4 py-2 data-[state=active]:border-primary/40 data-[state=active]:bg-primary/12 data-[state=active]:text-primary"
          >
            Modules
          </TabsTrigger>
        </TabsList>

        <TabsContent value="roles" className="mt-0 space-y-4 outline-none">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <Shield className="size-4 text-primary" />
                Roles ({filteredRoles.length})
              </h2>
              <div className="relative w-full max-w-xs">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={roleSearch}
                  onChange={(event) => setRoleSearch(event.target.value)}
                  placeholder="Search roles..."
                  className="h-9 pl-8"
                />
              </div>
              <Select
                value={statusFilter}
                onValueChange={(value) => setStatusFilter(value as typeof statusFilter)}
              >
                <SelectTrigger className="h-9 w-[8.5rem]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="button" className="gap-1.5" onClick={() => setCreating(true)}>
              <Plus className="size-4" />
              Create Role
            </Button>
          </div>

          {matrix.isLoading ? <LoadingState variant="rows" /> : null}
          {matrix.isError ? (
            <ErrorState
              title="Could not load roles"
              error={matrix.error}
              onRetry={() => void matrix.refetch()}
            />
          ) : null}

          {!matrix.isLoading && !matrix.isError && filteredRoles.length === 0 ? (
            <EmptyState
              title="No roles found"
              description={
                roles.length === 0
                  ? 'Create a role to start assigning permissions.'
                  : 'Try a different search or status filter.'
              }
              action={
                roles.length === 0 ? (
                  <Button type="button" onClick={() => setCreating(true)}>
                    Create Role
                  </Button>
                ) : undefined
              }
            />
          ) : null}

          {!matrix.isLoading && !matrix.isError && pageRows.length > 0 ? (
            <div className="overflow-hidden rounded-xl border border-border/80 bg-card/40">
              <DataTable
                columns={columns}
                data={pageRows}
                getRowId={(row) => row.id}
                onRowClick={(row) => setSelectedRoleId(row.id)}
                rowClassName={(row) =>
                  cn(
                    selectedRoleId === row.id || configRoleId === row.id
                      ? 'bg-primary/8 ring-1 ring-inset ring-primary/40'
                      : undefined,
                  )
                }
              />
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 px-4 py-3 text-xs text-muted-foreground">
                <p>
                  Showing {(safePage - 1) * pageSize + 1} –{' '}
                  {Math.min(safePage * pageSize, filteredRoles.length)} of {filteredRoles.length}{' '}
                  roles
                </p>
                <div className="flex items-center gap-2">
                  <Select
                    value={String(pageSize)}
                    onValueChange={(value) => setPageSize(Number(value))}
                  >
                    <SelectTrigger className="h-8 w-[5.5rem]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[10, 20, 50].map((size) => (
                        <SelectItem key={size} value={String(size)}>
                          {size} / page
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Prev
                  </Button>
                  <span className="tabular-nums">
                    {safePage} / {pageCount}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={safePage >= pageCount}
                    onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </div>
          ) : null}
        </TabsContent>

        <TabsContent value="users" className="mt-0 outline-none">
          <AccessUsersPanel />
        </TabsContent>

        <TabsContent value="modules" className="mt-0 outline-none">
          <AccessModulesPanel canManage={isSuperAdmin} />
        </TabsContent>
      </Tabs>

      <AccessConfigurationDrawer
        open={Boolean(configRoleId)}
        role={configRole}
        permissions={permissions}
        saving={savePermissions.isPending}
        onOpenChange={(open) => {
          if (!open) setConfigRoleId(null);
        }}
        onSave={async (permissionIds) => {
          if (!configRoleId) return;
          await savePermissions.mutateAsync({ id: configRoleId, permissionIds });
        }}
      />

      <CompactFormSheet
        open={creating}
        onOpenChange={setCreating}
        title="Create Role"
        description="Define a company role, optionally copying permissions from an existing role."
        width="lg"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setCreating(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!newName.trim() || createRole.isPending}
              onClick={() => createRole.mutate()}
            >
              {createRole.isPending ? 'Creating…' : 'Create Role'}
            </Button>
          </>
        }
      >
        <div className="space-y-1.5">
          <Label htmlFor="access-new-role-name">Role name</Label>
          <Input
            id="access-new-role-name"
            value={newName}
            maxLength={100}
            placeholder="e.g. Finance Approver"
            onChange={(event) => setNewName(event.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="access-new-role-desc">Description</Label>
          <Textarea
            id="access-new-role-desc"
            value={newDescription}
            maxLength={500}
            rows={3}
            placeholder="What this role is responsible for"
            onChange={(event) => setNewDescription(event.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="access-copy-from">Copy permissions from</Label>
          <Select value={copyFromRoleId} onValueChange={setCopyFromRoleId}>
            <SelectTrigger id="access-copy-from">
              <SelectValue placeholder="None" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="NONE">Start blank</SelectItem>
              {roles.map((role) => (
                <SelectItem key={role.id} value={role.id}>
                  {role.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CompactFormSheet>
    </AdminPage>
  );
}
