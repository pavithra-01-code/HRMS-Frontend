/**
 * Time Masters → Setup (Location, Leave/Attendance Policy Mapping)
 * and Configuration → Leave Policy hub (Policies + Types toolbar pills).
 */
import type { ColumnDef } from '@tanstack/react-table';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MapPin, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';

import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { TableRowIconActions } from '@/components/common/EditDeleteIconButtons';
import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { StatGrid } from '@/components/common/StatGrid';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ModuleSectionTabs } from '@/components/navigation/ModuleSectionTabs';
import {
  ToolbarSegmentedControl,
  ToolbarSegmentedItem,
} from '@/components/navigation/ToolbarSegmentedControl';
import { PageTransition } from '@/components/motion/PageTransition';
import { DataTable } from '@/components/tables/DataTable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  attendanceRequestPoliciesApi,
  attendanceRequestPolicyKeys,
  type AttendanceRequestPolicyDetail,
  type AttendanceRequestPolicyRow,
} from '@/services/hrms/attendanceRequestPolicies';
import {
  organizationApi,
  organizationKeys,
  type BranchRow,
  type SaveBranch,
} from '@/services/hrms/organization';
import {
  timeKeys,
  timeMastersApi,
  type PolicyDetail,
  type PolicyRow,
} from '@/services/hrms/timeMasters';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';

import { SplConfigurationPage } from '@/modules/leave/spl/SplConfigurationPage';

import {
  TimeMastersLeavePoliciesPage,
  TimeMastersLeaveTypesPage,
} from './TimeMasterScreens';

function emptyBranch(): SaveBranch {
  return {
    name: '',
    code: '',
    city: '',
    state: '',
    country: 'India',
    postalCode: '',
    addressLine1: '',
    timeZoneId: 'India Standard Time',
    isHeadOffice: false,
    isActive: true,
  };
}

/** Setup → Location (org.Branch). */
export function TimeMastersLocationsPage() {
  usePageTitle('Location');
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'all' | 'Active' | 'Inactive'>('all');
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string>();
  const [draft, setDraft] = useState<SaveBranch>(emptyBranch());

  const list = useQuery({
    queryKey: organizationKeys.branches({ search, status }),
    queryFn: () =>
      organizationApi.branches({
        searchTerm: search || undefined,
        status: status === 'all' ? undefined : status,
      }),
  });
  const rows = list.data?.items ?? [];
  const active = rows.filter((row) => row.isActive).length;

  const save = useMutation({
    mutationFn: () =>
      editingId
        ? organizationApi.updateBranch(editingId, draft)
        : organizationApi.createBranch(draft),
    onSuccess: async () => {
      notify.success(editingId ? 'Location updated' : 'Location created');
      setOpen(false);
      await qc.invalidateQueries({ queryKey: organizationKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not save location'),
  });

  const remove = useMutation({
    mutationFn: (id: string) => organizationApi.deleteBranch(id),
    onSuccess: async () => {
      notify.success('Location removed');
      await qc.invalidateQueries({ queryKey: organizationKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not delete location'),
  });

  const columns = useMemo<ColumnDef<BranchRow>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Location',
        cell: ({ row }) => (
          <div>
            <p className="font-medium">{row.original.name}</p>
            <p className="text-xs text-muted-foreground font-mono">{row.original.code}</p>
          </div>
        ),
      },
      {
        id: 'city',
        header: 'City',
        cell: ({ row }) => row.original.city || '—',
      },
      {
        id: 'timezone',
        header: 'Time zone',
        cell: ({ row }) => row.original.timeZoneId || '—',
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <StatusBadge
            label={row.original.isActive ? 'Active' : 'Inactive'}
            tone={row.original.isActive ? 'success' : 'danger'}
          />
        ),
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => (
          <TableRowIconActions
            onEdit={() => {
              setEditingId(row.original.id);
              setDraft({
                companyId: row.original.companyId,
                code: row.original.code ?? '',
                name: row.original.name,
                addressLine1: row.original.addressLine1,
                addressLine2: row.original.addressLine2,
                city: row.original.city,
                state: row.original.state,
                postalCode: row.original.postalCode,
                country: row.original.country,
                timeZoneId: row.original.timeZoneId,
                latitude: row.original.latitude,
                longitude: row.original.longitude,
                isHeadOffice: row.original.isHeadOffice,
                isActive: row.original.isActive,
              });
              setOpen(true);
            }}
            onDelete={() => remove.mutate(row.original.id)}
          />
        ),
      },
    ],
    [remove],
  );

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title="Location"
        description="Define offices and work locations used by holidays, shifts, and policy mapping."
        actions={
          <Button
            type="button"
            onClick={() => {
              setEditingId(undefined);
              setDraft(emptyBranch());
              setOpen(true);
            }}
          >
            <Plus aria-hidden />
            Add Location
          </Button>
        }
      />
      <StatGrid>
        <KpiCard label="Total Locations" value={String(rows.length)} icon={MapPin} tone="info" />
        <KpiCard label="Active" value={String(active)} icon={MapPin} tone="success" />
        <KpiCard label="Inactive" value={String(rows.length - active)} icon={MapPin} tone="danger" />
      </StatGrid>
      <ModuleSectionTabs />
      <div className="flex flex-wrap gap-2">
        <Input
          className="max-w-xs"
          placeholder="Search by name or code…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <Select value={status} onValueChange={(value) => setStatus(value as typeof status)}>
          <SelectTrigger className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All status</SelectItem>
            <SelectItem value="Active">Active</SelectItem>
            <SelectItem value="Inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <DataTable columns={columns} data={rows} />

      <CompactFormSheet
        open={open}
        onOpenChange={setOpen}
        title={editingId ? 'Edit Location' : 'Add Location'}
        description="Company office or work site."
        width="md"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={save.isPending || !draft.name.trim()}
              onClick={() => save.mutate()}
            >
              Save
            </Button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Location name</Label>
            <Input
              value={draft.name}
              onChange={(event) => setDraft((prev) => ({ ...prev, name: event.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Code</Label>
            <Input
              value={draft.code ?? ''}
              onChange={(event) =>
                setDraft((prev) => ({ ...prev, code: event.target.value.toUpperCase() }))
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label>City</Label>
            <Input
              value={draft.city ?? ''}
              onChange={(event) => setDraft((prev) => ({ ...prev, city: event.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label>State</Label>
            <Input
              value={draft.state ?? ''}
              onChange={(event) => setDraft((prev) => ({ ...prev, state: event.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Country</Label>
            <Input
              value={draft.country ?? ''}
              onChange={(event) => setDraft((prev) => ({ ...prev, country: event.target.value }))}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Address</Label>
            <Input
              value={draft.addressLine1 ?? ''}
              onChange={(event) =>
                setDraft((prev) => ({ ...prev, addressLine1: event.target.value }))
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label>Postal code</Label>
            <Input
              value={draft.postalCode ?? ''}
              onChange={(event) =>
                setDraft((prev) => ({ ...prev, postalCode: event.target.value }))
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label>Time zone</Label>
            <Input
              value={draft.timeZoneId ?? ''}
              onChange={(event) =>
                setDraft((prev) => ({ ...prev, timeZoneId: event.target.value }))
              }
            />
          </div>
          <div className="flex items-center gap-2 sm:col-span-2">
            <Switch
              checked={draft.isActive}
              onCheckedChange={(value) => setDraft((prev) => ({ ...prev, isActive: value }))}
            />
            <Label>Active</Label>
          </div>
        </div>
      </CompactFormSheet>
    </PageTransition>
  );
}

type MappingRow = {
  id: string;
  policyId: string;
  policyName: string;
  policyCode: string;
  targetType: string;
  targetLabel: string;
};

function MappingScopeFields({
  targetType,
  setTargetType,
  targetKey,
  setTargetKey,
  allowBranch = false,
}: {
  targetType: string;
  setTargetType: (value: string) => void;
  targetKey: string;
  setTargetKey: (value: string) => void;
  allowBranch?: boolean;
}) {
  const lookups = useQuery({
    queryKey: timeKeys.lookups,
    queryFn: () => timeMastersApi.lookups(),
  });

  return (
    <>
      <div className="space-y-1.5">
        <Label>Scope</Label>
        <Select
          value={targetType}
          onValueChange={(value) => {
            setTargetType(value);
            setTargetKey('');
          }}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Company">Company-wide</SelectItem>
            {allowBranch ? <SelectItem value="Branch">Location</SelectItem> : null}
            <SelectItem value="Department">Department</SelectItem>
            <SelectItem value="EmploymentType">Employment type</SelectItem>
            <SelectItem value="Employee">Employee</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {allowBranch && targetType === 'Branch' ? (
        <div className="space-y-1.5">
          <Label>Location</Label>
          <Select value={targetKey} onValueChange={setTargetKey}>
            <SelectTrigger>
              <SelectValue placeholder="Select location" />
            </SelectTrigger>
            <SelectContent>
              {(lookups.data?.branches ?? []).map((row) => (
                <SelectItem key={row.id} value={row.id}>
                  {row.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}
      {targetType === 'Department' ? (
        <div className="space-y-1.5">
          <Label>Department</Label>
          <Select value={targetKey} onValueChange={setTargetKey}>
            <SelectTrigger>
              <SelectValue placeholder="Select department" />
            </SelectTrigger>
            <SelectContent>
              {(lookups.data?.departments ?? []).map((row) => (
                <SelectItem key={row.id} value={row.id}>
                  {row.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}
      {targetType === 'EmploymentType' ? (
        <div className="space-y-1.5">
          <Label>Employment type</Label>
          <Select value={targetKey} onValueChange={setTargetKey}>
            <SelectTrigger>
              <SelectValue placeholder="Select type" />
            </SelectTrigger>
            <SelectContent>
              {(lookups.data?.employmentTypes ?? []).map((row) => (
                <SelectItem key={row} value={row}>
                  {row}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}
      {targetType === 'Employee' ? (
        <div className="space-y-1.5">
          <Label>Employee</Label>
          <Select value={targetKey} onValueChange={setTargetKey}>
            <SelectTrigger>
              <SelectValue placeholder="Select employee" />
            </SelectTrigger>
            <SelectContent>
              {(lookups.data?.employees ?? []).map((row) => (
                <SelectItem key={row.id} value={row.id}>
                  {row.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}
    </>
  );
}

/** Setup → Leave Policy Mapping. */
export function LeavePolicyMappingPage() {
  usePageTitle('Leave Policy Mapping');
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [policyId, setPolicyId] = useState('');
  const [targetType, setTargetType] = useState('Company');
  const [targetKey, setTargetKey] = useState('');

  const policiesQuery = useQuery({
    queryKey: timeKeys.policies({}),
    queryFn: () => timeMastersApi.policies({ pageSize: '200' }),
  });
  const policies = policiesQuery.data?.items ?? [];

  const detailsQuery = useQuery({
    queryKey: ['leave-policy-mapping', policies.map((row) => row.id).join(',')],
    enabled: policies.length > 0,
    queryFn: async () => {
      const details = await Promise.all(
        policies.map((row) => timeMastersApi.policy(row.id).catch(() => null)),
      );
      return details.filter(Boolean) as PolicyDetail[];
    },
  });

  const rows: MappingRow[] = useMemo(() => {
    const out: MappingRow[] = [];
    for (const detail of detailsQuery.data ?? []) {
      for (const assignment of detail.assignments ?? []) {
        out.push({
          id: assignment.id,
          policyId: detail.id,
          policyName: detail.name,
          policyCode: detail.code,
          targetType: assignment.targetType,
          targetLabel: assignment.targetLabel,
        });
      }
    }
    return out;
  }, [detailsQuery.data]);

  const add = useMutation({
    mutationFn: () =>
      timeMastersApi.addPolicyAssignment(policyId, {
        targetType,
        targetKey: targetType === 'Company' ? '' : targetKey,
      }),
    onSuccess: async () => {
      notify.success('Leave policy mapped');
      setOpen(false);
      await qc.invalidateQueries({ queryKey: timeKeys.all });
      await qc.invalidateQueries({ queryKey: ['leave-policy-mapping'] });
    },
    onError: (error) => notify.error(error, 'Could not map leave policy'),
  });

  const remove = useMutation({
    mutationFn: (id: string) => timeMastersApi.deletePolicyAssignment(id),
    onSuccess: async () => {
      notify.success('Mapping removed');
      await qc.invalidateQueries({ queryKey: timeKeys.all });
      await qc.invalidateQueries({ queryKey: ['leave-policy-mapping'] });
    },
    onError: (error) => notify.error(error, 'Could not remove mapping'),
  });

  const columns = useMemo<ColumnDef<MappingRow>[]>(
    () => [
      {
        accessorKey: 'policyName',
        header: 'Leave policy',
        cell: ({ row }) => (
          <div>
            <p className="font-medium">{row.original.policyName}</p>
            <p className="text-xs text-primary font-mono">{row.original.policyCode}</p>
          </div>
        ),
      },
      { accessorKey: 'targetType', header: 'Scope type' },
      { accessorKey: 'targetLabel', header: 'Applies to' },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => (
          <TableRowIconActions onDelete={() => remove.mutate(row.original.id)} />
        ),
      },
    ],
    [remove],
  );

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title="Leave Policy Mapping"
        description="Assign existing leave policies to company, location, department, employment type, or employees."
        actions={
          <Button type="button" onClick={() => setOpen(true)}>
            <Plus aria-hidden />
            Add Mapping
          </Button>
        }
      />
      <StatGrid>
        <KpiCard label="Mappings" value={String(rows.length)} tone="info" />
        <KpiCard label="Policies" value={String(policies.length)} tone="primary" />
      </StatGrid>
      <ModuleSectionTabs />
      {detailsQuery.isError ? (
        <p className="text-sm text-destructive">{getErrorMessage(detailsQuery.error)}</p>
      ) : null}
      <DataTable columns={columns} data={rows} />

      <CompactFormSheet
        open={open}
        onOpenChange={setOpen}
        title="Map Leave Policy"
        description="Organization scope → Leave policy."
        width="md"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={
                add.isPending || !policyId || (targetType !== 'Company' && !targetKey.trim())
              }
              onClick={() => add.mutate()}
            >
              Save
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Leave policy</Label>
            <Select value={policyId} onValueChange={setPolicyId}>
              <SelectTrigger>
                <SelectValue placeholder="Select policy" />
              </SelectTrigger>
              <SelectContent>
                {policies.map((row: PolicyRow) => (
                  <SelectItem key={row.id} value={row.id}>
                    {row.name} ({row.code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <MappingScopeFields
            targetType={targetType}
            setTargetType={setTargetType}
            targetKey={targetKey}
            setTargetKey={setTargetKey}
            allowBranch
          />
        </div>
      </CompactFormSheet>
    </PageTransition>
  );
}

/** Setup → Attendance Policy Mapping. */
export function AttendancePolicyMappingPage() {
  usePageTitle('Attendance Policy Mapping');
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [policyId, setPolicyId] = useState('');
  const [targetType, setTargetType] = useState('Company');
  const [targetKey, setTargetKey] = useState('');

  const policiesQuery = useQuery({
    queryKey: attendanceRequestPolicyKeys.list({ pageSize: '200' }),
    queryFn: () => attendanceRequestPoliciesApi.list({ pageSize: '200' }),
  });
  const policies = policiesQuery.data?.items ?? [];

  const detailsQuery = useQuery({
    queryKey: ['attendance-policy-mapping', policies.map((row) => row.id).join(',')],
    enabled: policies.length > 0,
    queryFn: async () => {
      const details = await Promise.all(
        policies.map((row) => attendanceRequestPoliciesApi.get(row.id).catch(() => null)),
      );
      return details.filter(Boolean) as AttendanceRequestPolicyDetail[];
    },
  });

  const rows: MappingRow[] = useMemo(() => {
    const out: MappingRow[] = [];
    for (const detail of detailsQuery.data ?? []) {
      for (const assignment of detail.assignments ?? []) {
        out.push({
          id: assignment.id,
          policyId: detail.id,
          policyName: detail.name,
          policyCode: detail.code,
          targetType: assignment.targetType,
          targetLabel: assignment.targetLabel,
        });
      }
    }
    return out;
  }, [detailsQuery.data]);

  const add = useMutation({
    mutationFn: () =>
      attendanceRequestPoliciesApi.addAssignment(policyId, {
        targetType,
        targetKey: targetType === 'Company' ? undefined : targetKey,
      }),
    onSuccess: async () => {
      notify.success('Attendance policy mapped');
      setOpen(false);
      await qc.invalidateQueries({ queryKey: attendanceRequestPolicyKeys.all });
      await qc.invalidateQueries({ queryKey: ['attendance-policy-mapping'] });
    },
    onError: (error) => notify.error(error, 'Could not map attendance policy'),
  });

  const remove = useMutation({
    mutationFn: (id: string) => attendanceRequestPoliciesApi.deleteAssignment(id),
    onSuccess: async () => {
      notify.success('Mapping removed');
      await qc.invalidateQueries({ queryKey: attendanceRequestPolicyKeys.all });
      await qc.invalidateQueries({ queryKey: ['attendance-policy-mapping'] });
    },
    onError: (error) => notify.error(error, 'Could not remove mapping'),
  });

  const columns = useMemo<ColumnDef<MappingRow>[]>(
    () => [
      {
        accessorKey: 'policyName',
        header: 'Attendance policy',
        cell: ({ row }) => (
          <div>
            <p className="font-medium">{row.original.policyName}</p>
            <p className="text-xs text-primary font-mono">{row.original.policyCode}</p>
          </div>
        ),
      },
      { accessorKey: 'targetType', header: 'Scope type' },
      { accessorKey: 'targetLabel', header: 'Applies to' },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => (
          <TableRowIconActions onDelete={() => remove.mutate(row.original.id)} />
        ),
      },
    ],
    [remove],
  );

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title="Attendance Policy Mapping"
        description="Assign existing attendance policies to organizational scopes. Rules stay on the policy — this page only maps them."
        actions={
          <Button type="button" onClick={() => setOpen(true)}>
            <Plus aria-hidden />
            Add Mapping
          </Button>
        }
      />
      <StatGrid>
        <KpiCard label="Mappings" value={String(rows.length)} tone="info" />
        <KpiCard label="Policies" value={String(policies.length)} tone="primary" />
      </StatGrid>
      <ModuleSectionTabs />
      <DataTable columns={columns} data={rows} />

      <CompactFormSheet
        open={open}
        onOpenChange={setOpen}
        title="Map Attendance Policy"
        description="Organization scope → Attendance policy."
        width="md"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={
                add.isPending || !policyId || (targetType !== 'Company' && !targetKey.trim())
              }
              onClick={() => add.mutate()}
            >
              Save
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Attendance policy</Label>
            <Select value={policyId} onValueChange={setPolicyId}>
              <SelectTrigger>
                <SelectValue placeholder="Select policy" />
              </SelectTrigger>
              <SelectContent>
                {policies.map((row: AttendanceRequestPolicyRow) => (
                  <SelectItem key={row.id} value={row.id}>
                    {row.name} ({row.code}) · {row.requestType}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <MappingScopeFields
            targetType={targetType}
            setTargetType={setTargetType}
            targetKey={targetKey}
            setTargetKey={setTargetKey}
          />
        </div>
      </CompactFormSheet>
    </PageTransition>
  );
}

/** Configuration → Leave Policy (Policies + Types + Special Permission Leave in table toolbar). */
export function TimeMastersLeavePolicyHubPage() {
  usePageTitle('Leave Policy');
  const [tab, setTab] = useState<'policies' | 'types' | 'spl'>('policies');
  const leaveViewTabs = (
    <ToolbarSegmentedControl aria-label="Leave policy view">
      <ToolbarSegmentedItem active={tab === 'policies'} onClick={() => setTab('policies')}>
        Leave Policies
      </ToolbarSegmentedItem>
      <ToolbarSegmentedItem active={tab === 'types'} onClick={() => setTab('types')}>
        Leave Types
      </ToolbarSegmentedItem>
      <ToolbarSegmentedItem active={tab === 'spl'} onClick={() => setTab('spl')}>
        Special Permission Leave
      </ToolbarSegmentedItem>
    </ToolbarSegmentedControl>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Leave Policy"
        description="Bundle leave types into yearly policies, manage the leave type catalogue, or configure Special Permission Leave."
      />
      {tab === 'policies' ? (
        <TimeMastersLeavePoliciesPage panel toolbarSearch={leaveViewTabs} />
      ) : tab === 'types' ? (
        <TimeMastersLeaveTypesPage panel toolbarSearch={leaveViewTabs} />
      ) : (
        <SplConfigurationPage panel toolbarSearch={leaveViewTabs} />
      )}
    </div>
  );
}
