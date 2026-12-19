import type { ColumnDef } from '@tanstack/react-table';
import { Coffee, Copy, Pencil, Plus, Power, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { ModuleSectionTabs } from '@/components/navigation/ModuleSectionTabs';
import { PageTransition } from '@/components/motion/PageTransition';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import {
  ToolbarSegmentedControl,
  ToolbarSegmentedItem,
} from '@/components/navigation/ToolbarSegmentedControl';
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
import { Skeleton } from '@/components/ui/skeleton';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  breakKeys,
  breakManagementApi,
  type BreakConfigurationRow,
  type SaveBreakConfiguration,
} from '@/services/hrms/breakManagement';
import { timeKeys, timeMastersApi } from '@/services/hrms/timeMasters';
import { notify } from '@/services/notification/toast.service';

function emptyForm(shiftId: string, shiftName?: string): SaveBreakConfiguration {
  const today = new Date().toISOString().slice(0, 10);
  return {
    configurationName: shiftName ? `${shiftName} Break Policy` : 'Break Policy',
    shiftId,
    breakName: '',
    startTime: '11:45',
    endTime: '12:00',
    allowedMinutes: 15,
    graceMinutes: 5,
    maximumMinutes: 20,
    dailyGraceMinutes: 5,
    graceMode: 'DailyTotal',
    applicableDays: null,
    applicableDepartmentIds: null,
    effectiveFrom: today,
    effectiveTo: null,
    isActive: true,
  };
}

function formatClock(value: string) {
  const [h, m] = value.split(':').map(Number);
  if (h === undefined || m === undefined || Number.isNaN(h) || Number.isNaN(m)) return value;
  const date = new Date();
  date.setHours(h, m, 0, 0);
  return date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

function isCurrentOrFuture(row: BreakConfigurationRow, today: string) {
  return !row.effectiveTo || row.effectiveTo.slice(0, 10) >= today;
}

export function BreakManagementPage() {
  usePageTitle('Break Management');
  const queryClient = useQueryClient();
  const [shiftId, setShiftId] = useState<string>('');
  const [copyTargetId, setCopyTargetId] = useState<string>('');
  const [editing, setEditing] = useState<BreakConfigurationRow | null>(null);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('policies');
  const [form, setForm] = useState<SaveBreakConfiguration>(() => emptyForm(''));

  const lookups = useQuery({ queryKey: timeKeys.lookups, queryFn: () => timeMastersApi.lookups() });
  const shifts = lookups.data?.shifts ?? [];
  const effectiveShiftId = shiftId || shifts[0]?.id || '';
  const shiftName = shifts.find((shift) => shift.id === effectiveShiftId)?.name;

  const configs = useQuery({
    queryKey: breakKeys.configs(effectiveShiftId),
    queryFn: () => breakManagementApi.list(effectiveShiftId),
    enabled: Boolean(effectiveShiftId),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: breakKeys.all });
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const body = {
        ...form,
        shiftId: effectiveShiftId,
        maximumMinutes:
          form.maximumMinutes > 0
            ? form.maximumMinutes
            : form.allowedMinutes + Math.max(0, form.graceMinutes),
      };
      if (editing) return breakManagementApi.update(editing.id, body);
      return breakManagementApi.create(body);
    },
    onSuccess: () => {
      notify.success(editing ? 'Break updated.' : 'Break added.');
      setOpen(false);
      setEditing(null);
      invalidate();
    },
    onError: (error) => notify.error(getErrorMessage(error)),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      breakManagementApi.setStatus(id, isActive),
    onSuccess: () => {
      notify.success('Status updated.');
      invalidate();
    },
    onError: (error) => notify.error(getErrorMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => breakManagementApi.remove(id),
    onSuccess: () => {
      notify.success('Break deleted.');
      invalidate();
    },
    onError: (error) => notify.error(getErrorMessage(error)),
  });

  const seedMutation = useMutation({
    mutationFn: () => breakManagementApi.seedDefaults(effectiveShiftId),
    onSuccess: () => {
      notify.success('Default breaks created.');
      invalidate();
    },
    onError: (error) => notify.error(getErrorMessage(error)),
  });

  const copyMutation = useMutation({
    mutationFn: () => breakManagementApi.copy(effectiveShiftId, copyTargetId),
    onSuccess: () => {
      notify.success('Configuration copied.');
      setCopyTargetId('');
      invalidate();
    },
    onError: (error) => notify.error(getErrorMessage(error)),
  });

  const today = new Date().toISOString().slice(0, 10);
  const rows = configs.data?.breaks ?? [];
  const activeRows = rows.filter((row) => row.isActive && isCurrentOrFuture(row, today));
  const historyRows = rows.filter((row) => !row.isActive || !isCurrentOrFuture(row, today));
  const totalAllowed = configs.data?.totalAllowedMinutes ?? activeRows.reduce((sum, row) => sum + row.allowedMinutes, 0);
  const dailyGrace = configs.data?.totalDailyGraceMinutes ?? activeRows[0]?.dailyGraceMinutes ?? 0;
  const graceMode = configs.data?.graceMode ?? activeRows[0]?.graceMode ?? 'DailyTotal';
  const openEditor = (row?: BreakConfigurationRow) => {
    if (row) {
      setEditing(row);
      setForm({
        configurationName: row.configurationName,
        shiftId: row.shiftId,
        breakName: row.breakName,
        startTime: row.startTime,
        endTime: row.endTime,
        allowedMinutes: row.allowedMinutes,
        graceMinutes: row.graceMinutes,
        maximumMinutes: row.maximumMinutes,
        dailyGraceMinutes: row.dailyGraceMinutes,
        graceMode: row.graceMode || 'DailyTotal',
        applicableDays: row.applicableDays,
        applicableDepartmentIds: row.applicableDepartmentIds,
        effectiveFrom: row.effectiveFrom.slice(0, 10),
        effectiveTo: row.effectiveTo?.slice(0, 10) ?? null,
        isActive: row.isActive,
      });
    } else {
      setEditing(null);
      setForm(emptyForm(effectiveShiftId, shiftName));
    }
    setOpen(true);
  };

  const columns = useMemo<ColumnDef<BreakConfigurationRow>[]>(
    () => [
      { accessorKey: 'breakName', header: 'Break Name' },
      {
        id: 'scheduled',
        header: 'Scheduled Time',
        cell: ({ row }) =>
          `${formatClock(row.original.startTime)} – ${formatClock(row.original.endTime)}`,
      },
      {
        accessorKey: 'allowedMinutes',
        header: 'Allowed Duration',
        cell: ({ row }) => `${row.original.allowedMinutes} min`,
      },
      {
        accessorKey: 'graceMinutes',
        header: 'Grace Time',
        cell: ({ row }) => `${row.original.graceMinutes} min`,
      },
      {
        accessorKey: 'maximumMinutes',
        header: 'Maximum Duration',
        cell: ({ row }) => `${row.original.maximumMinutes} min`,
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <StatusBadge
            label={row.original.isActive ? 'Active' : 'Inactive'}
            tone={row.original.isActive ? 'success' : 'neutral'}
          />
        ),
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => (
          <DataTableRowActions
            label={row.original.breakName}
            actions={[
              {
                label: 'Edit',
                icon: Pencil,
                onSelect: () => openEditor(row.original),
              },
              {
                label: row.original.isActive ? 'Deactivate' : 'Activate',
                icon: Power,
                onSelect: () =>
                  statusMutation.mutate({
                    id: row.original.id,
                    isActive: !row.original.isActive,
                  }),
              },
              {
                label: 'Delete',
                icon: Trash2,
                destructive: true,
                onSelect: () => {
                  if (row.original.hasUsage) {
                    notify.warning('Used configurations cannot be deleted. Deactivate instead.');
                    return;
                  }
                  deleteMutation.mutate(row.original.id);
                },
              },
            ]}
          />
        ),
      },
    ],
    [deleteMutation, statusMutation],
  );

  return (
    <PageTransition>
      <div className="space-y-6">
        <PageHeader
          title="Break Management"
          description="Configure shift-wise break policies, grace rules, and effective-dated schedules."
          actions={
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={!effectiveShiftId || seedMutation.isPending || rows.length > 0}
                onClick={() => seedMutation.mutate()}
              >
                <Coffee />
                Seed defaults
              </Button>
              <Button type="button" disabled={!effectiveShiftId} onClick={() => openEditor()}>
                <Plus />
                Create Break Policy
              </Button>
            </div>
          }
        />

        <ModuleSectionTabs />

        <div className="grid gap-4 rounded-xl border bg-card p-4 shadow-sm lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="space-y-2">
            <Label>Shift</Label>
            <Select
              value={effectiveShiftId || undefined}
              onValueChange={(value) => setShiftId(value)}
            >
              <SelectTrigger className="max-w-md">
                <SelectValue placeholder="Select shift" />
              </SelectTrigger>
              <SelectContent>
                {shifts.map((shift) => (
                  <SelectItem key={shift.id} value={shift.id}>
                    {shift.extra ? `${shift.extra} — ${shift.name}` : shift.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <div className="space-y-2">
              <Label>Copy to shift</Label>
              <Select value={copyTargetId || undefined} onValueChange={setCopyTargetId}>
                <SelectTrigger className="w-56">
                  <SelectValue placeholder="Target shift" />
                </SelectTrigger>
                <SelectContent>
                  {shifts
                    .filter((shift) => shift.id !== effectiveShiftId)
                    .map((shift) => (
                      <SelectItem key={shift.id} value={shift.id}>
                        {shift.extra ? `${shift.extra} — ${shift.name}` : shift.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              type="button"
              variant="outline"
              disabled={!copyTargetId || copyMutation.isPending}
              onClick={() => copyMutation.mutate()}
            >
              <Copy />
              Copy configuration
            </Button>
          </div>
        </div>

        {configs.isLoading ? (
          <Skeleton className="h-64 w-full rounded-xl" />
        ) : configs.isError ? (
          <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
            {getErrorMessage(configs.error)}
          </p>
        ) : tab === 'policies' ? (
          <div className="space-y-4">
            <DataTable
              columns={columns}
              data={activeRows}
              getRowId={(row) => row.id}
              empty={
                <div className="space-y-2 py-8 text-center text-sm text-muted-foreground">
                  <p>No break configuration for this shift yet.</p>
                  <p>Use Seed defaults for Morning / Lunch / Evening, or Create Break Policy.</p>
                </div>
              }
              toolbar={(table) => (
                <DataTableToolbar
                  table={table}
                  search={
                    <ToolbarSegmentedControl aria-label="Break policy view">
                      <ToolbarSegmentedItem
                        active={tab === 'policies'}
                        onClick={() => setTab('policies')}
                      >
                        Break Policies
                      </ToolbarSegmentedItem>
                      <ToolbarSegmentedItem
                        active={tab === 'history'}
                        onClick={() => setTab('history')}
                      >
                        Policy History
                      </ToolbarSegmentedItem>
                    </ToolbarSegmentedControl>
                  }
                />
              )}
            />

            <div className="rounded-xl border border-primary/25 bg-primary/10 px-4 py-3 text-sm">
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                <span>
                  Total Allowed Break:{' '}
                  <strong className="tabular-nums">{totalAllowed} min</strong>
                </span>
                <span>
                  Total Grace (Daily):{' '}
                  <strong className="tabular-nums">{dailyGrace} min</strong>
                </span>
                <span>
                  Policy Mode:{' '}
                  <strong>
                    {graceMode === 'PerBreak' ? 'Per-Break Grace' : 'Daily Total Grace'}
                  </strong>
                </span>
              </div>
            </div>
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={historyRows}
            getRowId={(row) => row.id}
            empty={
              <p className="py-8 text-center text-sm text-muted-foreground">
                No inactive or expired break policies for this shift.
              </p>
            }
            toolbar={(table) => (
              <DataTableToolbar
                table={table}
                search={
                  <ToolbarSegmentedControl aria-label="Break policy view">
                    <ToolbarSegmentedItem
                      active={tab === 'policies'}
                      onClick={() => setTab('policies')}
                    >
                      Break Policies
                    </ToolbarSegmentedItem>
                    <ToolbarSegmentedItem
                      active={tab === 'history'}
                      onClick={() => setTab('history')}
                    >
                      Policy History
                    </ToolbarSegmentedItem>
                  </ToolbarSegmentedControl>
                }
              />
            )}
          />
        )}
      </div>

      <CompactFormSheet
        open={open}
        onOpenChange={setOpen}
        title={editing ? 'Edit break' : 'Add break'}
        description="Effective-dated break interval for the selected shift."
        footer={
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={saveMutation.isPending || !form.breakName.trim()}
              onClick={() => saveMutation.mutate()}
            >
              Save Configuration
            </Button>
          </div>
        }
      >
        <div className="grid gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="policyName">Policy Name</Label>
            <Input
              id="policyName"
              value={form.configurationName}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, configurationName: event.target.value }))
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="breakName">Break Name</Label>
            <Input
              id="breakName"
              value={form.breakName}
              onChange={(event) => setForm((prev) => ({ ...prev, breakName: event.target.value }))}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="startTime">Start Time</Label>
              <Input
                id="startTime"
                type="time"
                value={form.startTime}
                onChange={(event) => setForm((prev) => ({ ...prev, startTime: event.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="endTime">End Time</Label>
              <Input
                id="endTime"
                type="time"
                value={form.endTime}
                onChange={(event) => setForm((prev) => ({ ...prev, endTime: event.target.value }))}
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="allowed">Allowed (min)</Label>
              <Input
                id="allowed"
                type="number"
                min={1}
                value={form.allowedMinutes}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, allowedMinutes: Number(event.target.value) || 0 }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="grace">Grace (min)</Label>
              <Input
                id="grace"
                type="number"
                min={0}
                value={form.graceMinutes}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, graceMinutes: Number(event.target.value) || 0 }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="maximum">Maximum (min)</Label>
              <Input
                id="maximum"
                type="number"
                min={0}
                value={form.maximumMinutes}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, maximumMinutes: Number(event.target.value) || 0 }))
                }
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="dailyGrace">Daily Grace (min)</Label>
              <Input
                id="dailyGrace"
                type="number"
                min={0}
                value={form.dailyGraceMinutes}
                onChange={(event) =>
                  setForm((prev) => ({
                    ...prev,
                    dailyGraceMinutes: Number(event.target.value) || 0,
                  }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Grace Mode</Label>
              <Select
                value={form.graceMode}
                onValueChange={(value) => setForm((prev) => ({ ...prev, graceMode: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DailyTotal">Daily Total Grace</SelectItem>
                  <SelectItem value="PerBreak">Per-Break Grace</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="from">Effective From</Label>
              <Input
                id="from"
                type="date"
                value={form.effectiveFrom}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, effectiveFrom: event.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="to">Effective To</Label>
              <Input
                id="to"
                type="date"
                value={form.effectiveTo ?? ''}
                onChange={(event) =>
                  setForm((prev) => ({
                    ...prev,
                    effectiveTo: event.target.value || null,
                  }))
                }
              />
            </div>
          </div>
          <div className="flex items-center justify-between rounded-lg border px-3 py-2">
            <Label htmlFor="active">Active</Label>
            <Switch
              id="active"
              checked={form.isActive}
              onCheckedChange={(checked) => setForm((prev) => ({ ...prev, isActive: checked }))}
            />
          </div>
        </div>
      </CompactFormSheet>
    </PageTransition>
  );
}

export default BreakManagementPage;
