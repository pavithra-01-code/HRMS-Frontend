import { useMemo, useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import {
  CheckCircle2,
  Clock3,
  Package,
  PackagePlus,
  Plus,
  Trash2,
  UserRoundSearch,
} from 'lucide-react';

import { MetricCard, type MetricTone } from '@/components/common/MetricCard';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { PageNotice } from '@/components/feedback/PageNotice';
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
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import { formatDay } from '@/roles/common/hrms/statusLabel';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  assetKeys,
  assetsApi,
  type AllocationRow,
  type AssetRow,
} from '@/services/hrms/assets';
import { candidateOnboardingApi, candidateOnboardingKeys } from '@/services/hrms/candidateOnboardings';
import { employeeKeys, employeesApi, emptyDirectoryQuery } from '@/services/hrms/employees';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';

import { LifecycleOpsShell } from '../components/LifecycleOpsShell';

const CONDITIONS = ['New', 'Good', 'Fair', 'Damaged'];

function ackLabel(row: AllocationRow) {
  if (row.employeeAcknowledged) return 'Acknowledged';
  if (/pendingacknowledgement/i.test(row.allocationStatus)) return 'Pending Ack.';
  if (/returnrequested/i.test(row.allocationStatus)) return 'Return In Progress';
  if (/returned/i.test(row.allocationStatus)) return 'Returned';
  return row.allocationStatus || 'Assigned';
}

function ackTone(row: AllocationRow): 'success' | 'warning' | 'danger' | 'neutral' {
  if (row.employeeAcknowledged) return 'success';
  if (/pendingacknowledgement/i.test(row.allocationStatus)) return 'warning';
  if (/return/i.test(row.allocationStatus)) return 'neutral';
  return 'neutral';
}

type OnboardingAssignAssetsPageProps = {
  /** When true, skip LifecycleOpsShell so Global Onboarding can host this desk. */
  embedded?: boolean;
};

export default function OnboardingAssignAssetsPage({
  embedded = false,
}: OnboardingAssignAssetsPageProps) {
  const [params, setParams] = useSearchParams();
  const queryClient = useQueryClient();
  const employeePublicId = params.get('employeeId')?.trim() || '';
  const invitationId = params.get('invitationId')?.trim() || '';

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [assignMode, setAssignMode] = useState<'inventory' | 'other'>('inventory');
  const [selected, setSelected] = useState<number[]>([]);
  const [inventorySearch, setInventorySearch] = useState('');
  const [assignedSearch, setAssignedSearch] = useState('');
  const [pickerSearch, setPickerSearch] = useState('');
  const [handoverDate, setHandoverDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [condition, setCondition] = useState('Good');
  const [mandatoryAck, setMandatoryAck] = useState(true);
  const [remarks, setRemarks] = useState('');
  const [customName, setCustomName] = useState('');
  const [customCategoryId, setCustomCategoryId] = useState('');
  const [customSerial, setCustomSerial] = useState('');
  const [customBrand, setCustomBrand] = useState('');
  const [customModel, setCustomModel] = useState('');
  const [resolvingInviteId, setResolvingInviteId] = useState<string | null>(null);

  const convertedInvites = useQuery({
    queryKey: candidateOnboardingKeys.invitations({
      status: 'ConvertedToEmployee',
      searchTerm: pickerSearch || undefined,
    }),
    queryFn: () =>
      candidateOnboardingApi.invitations({
        status: 'ConvertedToEmployee',
        searchTerm: pickerSearch || undefined,
      }),
    enabled: !employeePublicId && !invitationId,
  });

  const employeeDirectoryQuery = useMemo(
    () => ({ ...emptyDirectoryQuery(), pageSize: 20, search: pickerSearch.trim() }),
    [pickerSearch],
  );
  const employeeDirectory = useQuery({
    queryKey: employeeKeys.list(employeeDirectoryQuery),
    queryFn: () => employeesApi.list(employeeDirectoryQuery),
    enabled: !employeePublicId && !invitationId && pickerSearch.trim().length >= 2,
  });

  const invitation = useQuery({
    queryKey: candidateOnboardingKeys.invitation(invitationId),
    queryFn: () => candidateOnboardingApi.invitation(invitationId),
    enabled: Boolean(invitationId) && !employeePublicId,
  });

  const resolvedEmployeeId =
    employeePublicId || invitation.data?.convertedEmployeeGuid || '';

  const selectInvitation = async (id: string) => {
    setResolvingInviteId(id);
    try {
      const detail = await candidateOnboardingApi.invitation(id);
      let employeePublicId = detail.convertedEmployeeGuid?.trim() || '';

      // Legacy invitations can be Converted without ConvertedEmployeeId linked.
      // Resolve by email/name so Assign Assets still opens the employee desk.
      if (!employeePublicId) {
        const search =
          detail.personalEmail?.trim() ||
          `${detail.firstName ?? ''} ${detail.lastName ?? ''}`.trim();
        if (search) {
          const matches = await employeesApi.list({
            ...emptyDirectoryQuery(),
            pageSize: 10,
            search,
          });
          const email = detail.personalEmail?.trim().toLowerCase() || '';
          const fullName = `${detail.firstName ?? ''} ${detail.lastName ?? ''}`
            .trim()
            .toLowerCase();
          const match =
            matches.items.find((row) => (row.officialEmail || '').toLowerCase() === email) ??
            matches.items.find((row) => (row.fullName || '').toLowerCase() === fullName) ??
            matches.items[0];
          employeePublicId = match?.id?.trim() || '';
        }
      }

      if (!employeePublicId) {
        notify.error('This invitation is not linked to an employee yet.');
        return;
      }

      setParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set('invitationId', id);
        next.set('employeeId', employeePublicId);
        return next;
      });
    } catch (error) {
      notify.error(error, 'Could not open converted employee');
    } finally {
      setResolvingInviteId(null);
    }
  };

  const selectEmployee = (id: string) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('employeeId', id);
      next.delete('invitationId');
      return next;
    });
  };

  const clearSelection = () => {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete('employeeId');
      next.delete('invitationId');
      return next;
    });
  };

  const employee = useQuery({
    queryKey: employeeKeys.detail(resolvedEmployeeId),
    queryFn: () => employeesApi.get(resolvedEmployeeId),
    enabled: Boolean(resolvedEmployeeId),
  });

  const allocations = useQuery({
    queryKey: [...assetKeys.allocations({ employeePublicId: resolvedEmployeeId, currentOnly: true })],
    queryFn: () =>
      assetsApi.allocations({
        employeePublicId: resolvedEmployeeId,
        currentOnly: true,
        pageSize: 200,
      }),
    enabled: Boolean(resolvedEmployeeId),
  });

  const summary = useQuery({
    queryKey: ['assets', 'onboarding-summary', resolvedEmployeeId],
    queryFn: () => assetsApi.onboardingSummary(resolvedEmployeeId),
    enabled: Boolean(resolvedEmployeeId),
  });

  const inventory = useQuery({
    queryKey: assetKeys.register({ availableOnly: true, search: inventorySearch }),
    queryFn: () =>
      assetsApi.assets({
        availableOnly: true,
        searchTerm: inventorySearch || undefined,
        pageSize: 100,
      }),
    enabled: drawerOpen && assignMode === 'inventory',
  });

  const lookups = useQuery({
    queryKey: assetKeys.lookups,
    queryFn: () => assetsApi.lookups(),
    enabled: drawerOpen,
  });

  const resetDrawerForm = () => {
    setSelected([]);
    setAssignMode('inventory');
    setRemarks('');
    setCustomName('');
    setCustomCategoryId('');
    setCustomSerial('');
    setCustomBrand('');
    setCustomModel('');
    setCondition('Good');
    setMandatoryAck(true);
    setHandoverDate(new Date().toISOString().slice(0, 10));
  };

  const assignedRows = allocations.data?.items ?? [];
  const visibleAssigned = useMemo(() => {
    const needle = assignedSearch.trim().toLowerCase();
    if (!needle) return assignedRows;
    return assignedRows.filter((row) =>
      [row.assetName, row.assetCode, row.categoryName, row.serialNumber, ackLabel(row)]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(needle),
    );
  }, [assignedRows, assignedSearch]);

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: assetKeys.all }),
      queryClient.invalidateQueries({ queryKey: ['assets', 'onboarding-summary', resolvedEmployeeId] }),
    ]);
  };

  const assign = useMutation({
    mutationFn: () =>
      assetsApi.assignOnboarding({
        employeePublicId: resolvedEmployeeId,
        assetIds: selected,
        conditionAtAllocation: condition,
        expectedReturnDate: handoverDate || null,
        requiresAcknowledgement: mandatoryAck,
        remarks: remarks || null,
      }),
    onSuccess: async (rows) => {
      notify.success(`${rows.length} asset${rows.length === 1 ? '' : 's'} assigned`);
      resetDrawerForm();
      setDrawerOpen(false);
      await refresh();
    },
    onError: (error) => notify.error(error, 'Could not assign assets'),
  });

  const assignCustom = useMutation({
    mutationFn: () => {
      const categoryId = Number(customCategoryId);
      if (!customName.trim()) throw new Error('Enter an asset name.');
      if (!categoryId) throw new Error('Select a category.');
      const category = lookups.data?.categories.find((row) => row.id === categoryId);
      return assetsApi.assignOnboardingCustom({
        employeePublicId: resolvedEmployeeId,
        assetCategoryId: categoryId,
        assetName: customName.trim(),
        itemType: category?.itemType || 'Asset',
        serialNumber: customSerial.trim() || null,
        brand: customBrand.trim() || null,
        modelNumber: customModel.trim() || null,
        conditionAtAllocation: condition,
        expectedReturnDate: handoverDate || null,
        requiresAcknowledgement: mandatoryAck,
        remarks: remarks || null,
      });
    },
    onSuccess: async () => {
      notify.success('Custom asset assigned');
      resetDrawerForm();
      setDrawerOpen(false);
      await refresh();
    },
    onError: (error) => notify.error(error, 'Could not assign custom asset'),
  });

  const remove = useMutation({
    mutationFn: (id: number) => assetsApi.cancelPendingAllocation(id),
    onSuccess: async () => {
      notify.success('Assignment removed');
      await refresh();
    },
    onError: (error) => notify.error(error, 'Could not remove assignment'),
  });

  const toggleAsset = (assetId: number) => {
    setSelected((prev) => (prev.includes(assetId) ? prev.filter((id) => id !== assetId) : [...prev, assetId]));
  };

  const person = employee.data;
  const busy = assign.isPending || assignCustom.isPending || remove.isPending;
  const categories = lookups.data?.categories ?? [];
  const customReady = Boolean(customName.trim() && customCategoryId);

  const content = (
    <>
      {!resolvedEmployeeId ? (
        <section className="space-y-4 rounded-2xl border border-border/70 bg-card/70 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-semibold">Select a converted employee</p>
              <p className="text-sm text-muted-foreground">
                Choose Zara (or any converted candidate) to open the Assign Assets desk.
              </p>
            </div>
            <UserRoundSearch className="size-5 text-muted-foreground" aria-hidden />
          </div>
          <SearchInput onSearch={setPickerSearch} placeholder="Search by name or email (e.g. Zara)" />

          {convertedInvites.isLoading ? <LoadingState variant="rows" /> : null}
          {convertedInvites.isError ? (
            <PageNotice tone="danger">{getErrorMessage(convertedInvites.error)}</PageNotice>
          ) : null}

          {(convertedInvites.data?.items ?? []).length > 0 ? (
            <ul className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border/60">
              {(convertedInvites.data?.items ?? []).map((row) => (
                <li key={row.id}>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between gap-3 px-3 py-3 text-left hover:bg-muted/40 disabled:opacity-60"
                    disabled={resolvingInviteId === row.id}
                    onClick={() => void selectInvitation(row.id)}
                  >
                    <span className="min-w-0">
                      <span className="block font-medium">
                        {row.firstName} {row.lastName}
                      </span>
                      <span className="block text-xs text-muted-foreground">{row.personalEmail}</span>
                    </span>
                    <StatusBadge label="Converted" tone="success" />
                  </button>
                </li>
              ))}
            </ul>
          ) : !convertedInvites.isLoading ? (
            <EmptyState
              icon={Package}
              title="No converted invitations found"
              description="Convert a candidate first, or search the employee directory below."
            />
          ) : null}

          {(employeeDirectory.data?.items ?? []).length > 0 ? (
            <div className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Employees matching “{pickerSearch}”
              </p>
              <ul className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border/60">
                {(employeeDirectory.data?.items ?? []).map((row) => (
                  <li key={row.id}>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between gap-3 px-3 py-3 text-left hover:bg-muted/40"
                      onClick={() => selectEmployee(row.id)}
                    >
                      <span className="min-w-0">
                        <span className="block font-medium">{row.fullName}</span>
                        <span className="block text-xs text-muted-foreground">
                          {[row.employeeCode, row.officialEmail || row.department].filter(Boolean).join(' · ')}
                        </span>
                      </span>
                      <StatusBadge label="Employee" tone="info" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ) : null}

      {resolvedEmployeeId && employee.isLoading ? <LoadingState variant="page" /> : null}
      {resolvedEmployeeId && employee.isError ? (
        <PageNotice tone="danger">{getErrorMessage(employee.error)}</PageNotice>
      ) : null}

      {person ? (
        <div className="space-y-4">
          <section className="flex flex-wrap items-center gap-4 rounded-2xl border border-border/50 bg-card/70 p-4">
            <PersonAvatar name={person.fullName} code={person.employeeCode} size="lg" previewable={false} />
            <div className="min-w-0 flex-1">
              <p className="text-lg font-semibold">
                {person.fullName}{' '}
                <span className="text-sm font-normal text-muted-foreground">({person.employeeCode})</span>
              </p>
              <p className="text-sm text-muted-foreground">
                {[person.designation, person.department].filter(Boolean).join(' · ')}
              </p>
              <div className="mt-2 grid gap-1 text-xs text-muted-foreground sm:grid-cols-2 lg:grid-cols-4">
                <p>Joining: {formatDay(person.joinDate)}</p>
                <p>Manager: {person.reportingManagerName || '—'}</p>
                <p>Email: {person.officialEmail || '—'}</p>
                <p>Status: {person.employmentStatus || (person.isActive ? 'Active' : 'Inactive')}</p>
              </div>
            </div>
            <StatusBadge label="In Progress" tone="warning" />
          </section>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
              icon={<Package className="size-4" />}
              label="Assigned Assets"
              value={summary.data?.assigned ?? assignedRows.length}
              tone="slate"
            />
            <SummaryCard
              icon={<Clock3 className="size-4" />}
              label="Pending Acknowledgement"
              value={summary.data?.pendingAcknowledgement ?? assignedRows.filter((r) => !r.employeeAcknowledged).length}
              tone="amber"
            />
            <SummaryCard
              icon={<CheckCircle2 className="size-4" />}
              label="Acknowledged"
              value={summary.data?.acknowledged ?? assignedRows.filter((r) => r.employeeAcknowledged).length}
              tone="green"
            />
            <SummaryCard
              icon={<PackagePlus className="size-4" />}
              label="Available in Inventory"
              value={summary.data?.availableInventory ?? '—'}
              tone="blue"
            />
          </div>

          <section className="overflow-hidden rounded-2xl border border-border/50 bg-card/70">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <p className="text-sm font-semibold">Assigned assets ({assignedRows.length})</p>
              <div className="flex flex-wrap items-center gap-2">
                <SearchInput
                  onSearch={setAssignedSearch}
                  placeholder="Search assigned assets"
                  className="w-[220px]"
                />
                <Button type="button" size="sm" onClick={() => setDrawerOpen(true)} disabled={!person}>
                  <Plus className="size-4" />
                  Add Asset
                </Button>
              </div>
            </div>

            {allocations.isLoading ? <LoadingState variant="rows" /> : null}
            {allocations.isError ? (
              <div className="p-4">
                <PageNotice tone="danger">{getErrorMessage(allocations.error)}</PageNotice>
              </div>
            ) : null}

            {!allocations.isLoading && visibleAssigned.length === 0 ? (
              <EmptyState
                icon={Package}
                title="No assets assigned yet"
                description="Click Add Asset to assign inventory from Asset Management."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 font-medium">Asset name</th>
                      <th className="px-3 py-2 font-medium">Code</th>
                      <th className="px-3 py-2 font-medium">Category</th>
                      <th className="px-3 py-2 font-medium">Serial</th>
                      <th className="px-3 py-2 font-medium">Assigned</th>
                      <th className="px-3 py-2 font-medium">Handover</th>
                      <th className="px-3 py-2 font-medium">Condition</th>
                      <th className="px-3 py-2 font-medium">Status</th>
                      <th className="px-3 py-2 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleAssigned.map((row) => (
                      <tr key={row.assetAllocationId} className="border-t border-border/50">
                        <td className="px-3 py-2.5 font-medium">{row.assetName}</td>
                        <td className="px-3 py-2.5 text-muted-foreground">{row.assetCode}</td>
                        <td className="px-3 py-2.5">{row.categoryName || '—'}</td>
                        <td className="px-3 py-2.5 text-muted-foreground">{row.serialNumber || '—'}</td>
                        <td className="px-3 py-2.5">{formatDay(String(row.allocatedDate).slice(0, 10))}</td>
                        <td className="px-3 py-2.5">
                          {row.expectedReturnDate ? formatDay(String(row.expectedReturnDate).slice(0, 10)) : '—'}
                        </td>
                        <td className="px-3 py-2.5">{row.conditionAtAllocation || '—'}</td>
                        <td className="px-3 py-2.5">
                          <StatusBadge label={ackLabel(row)} tone={ackTone(row)} />
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          {!row.employeeAcknowledged && row.isCurrent ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              disabled={busy}
                              onClick={() => {
                                if (window.confirm('Remove this unacknowledged assignment and return the asset to inventory?')) {
                                  remove.mutate(row.assetAllocationId);
                                }
                              }}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          ) : (
                            <span className="text-xs text-muted-foreground">Locked</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="border-t border-border/50 px-4 py-3 text-xs text-muted-foreground">
              Assets assigned here appear for the employee under My Space → Offboard → Asset Handover for acknowledgement,
              and reuse the same allocations in Offboarding Asset Handover.
            </p>
          </section>
        </div>
      ) : null}

      <Sheet
        open={drawerOpen}
        onOpenChange={(open) => {
          setDrawerOpen(open);
          if (!open) resetDrawerForm();
        }}
      >
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>Add Asset</SheetTitle>
            <SheetDescription>
              Assign from company inventory, or create a custom asset when it is not listed.
            </SheetDescription>
          </SheetHeader>

          <SheetBody className="space-y-4">
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-border/60 p-1">
              <Button
                type="button"
                variant={assignMode === 'inventory' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setAssignMode('inventory')}
              >
                Select from Inventory
              </Button>
              <Button
                type="button"
                variant={assignMode === 'other' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => {
                  setAssignMode('other');
                  if (!customCategoryId) {
                    const other =
                      categories.find((row) => /other/i.test(row.code ?? '')) ||
                      categories.find((row) => /other/i.test(row.name));
                    if (other) setCustomCategoryId(String(other.id));
                  }
                }}
              >
                Other
              </Button>
            </div>

            {assignMode === 'inventory' ? (
              <>
                <SearchInput onSearch={setInventorySearch} placeholder="Search inventory" />

                {inventory.isLoading ? <LoadingState variant="rows" /> : null}
                {inventory.isError ? <PageNotice tone="danger">{getErrorMessage(inventory.error)}</PageNotice> : null}

                <div className="max-h-[40vh] space-y-2 overflow-y-auto rounded-xl border border-border/60 p-2">
                  {(inventory.data?.items ?? []).length === 0 && !inventory.isLoading ? (
                    <EmptyState
                      title="No available assets"
                      description="All inventory is allocated or unavailable. Use Other to create a custom asset."
                    />
                  ) : (
                    (inventory.data?.items ?? []).map((asset: AssetRow) => {
                      const checked = selected.includes(asset.assetId);
                      return (
                        <label
                          key={asset.assetId}
                          className={cn(
                            'flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2',
                            checked ? 'border-primary bg-primary/5' : 'border-transparent hover:bg-muted/40',
                          )}
                        >
                          <input
                            type="checkbox"
                            className="mt-1"
                            checked={checked}
                            onChange={() => toggleAsset(asset.assetId)}
                          />
                          <span className="min-w-0">
                            <span className="block font-medium">{asset.assetName}</span>
                            <span className="block text-xs text-muted-foreground">
                              {[asset.categoryName, asset.assetCode, asset.serialNumber, asset.locationName]
                                .filter(Boolean)
                                .join(' · ')}
                            </span>
                          </span>
                        </label>
                      );
                    })
                  )}
                </div>
              </>
            ) : (
              <div className="space-y-3 rounded-xl border border-border/60 p-3">
                <p className="text-sm font-medium">Custom asset assign</p>
                <p className="text-xs text-muted-foreground">
                  Creates the asset in the register and assigns it to this employee in one step.
                </p>
                {lookups.isLoading ? <LoadingState variant="rows" /> : null}
                {lookups.isError ? <PageNotice tone="danger">{getErrorMessage(lookups.error)}</PageNotice> : null}
                <div className="space-y-1.5">
                  <Label htmlFor="custom-name">Asset name *</Label>
                  <Input
                    id="custom-name"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="e.g. ID Card, Access Badge, Laptop bag"
                    maxLength={200}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Category *</Label>
                  <Select value={customCategoryId || '__none'} onValueChange={(v) => setCustomCategoryId(v === '__none' ? '' : v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none">Select category</SelectItem>
                      {categories.map((row) => (
                        <SelectItem key={row.id} value={String(row.id)}>
                          {row.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="custom-brand">Brand</Label>
                    <Input
                      id="custom-brand"
                      value={customBrand}
                      onChange={(e) => setCustomBrand(e.target.value)}
                      maxLength={100}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="custom-model">Model</Label>
                    <Input
                      id="custom-model"
                      value={customModel}
                      onChange={(e) => setCustomModel(e.target.value)}
                      maxLength={100}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="custom-serial">Serial / reference</Label>
                  <Input
                    id="custom-serial"
                    value={customSerial}
                    onChange={(e) => setCustomSerial(e.target.value)}
                    placeholder="Optional serial or tag"
                    maxLength={100}
                  />
                </div>
              </div>
            )}

            <div className="space-y-3 rounded-xl border border-border/60 p-3">
              <div className="space-y-1.5">
                <Label htmlFor="handover-date">Expected handover date</Label>
                <Input
                  id="handover-date"
                  type="date"
                  value={handoverDate}
                  onChange={(e) => setHandoverDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Expected return condition</Label>
                <Select value={condition} onValueChange={setCondition}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CONDITIONS.map((item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">Mandatory acknowledgement</p>
                  <p className="text-xs text-muted-foreground">Employee must confirm receipt in Asset Handover.</p>
                </div>
                <Switch checked={mandatoryAck} onCheckedChange={setMandatoryAck} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="assign-remarks">Remarks</Label>
                <Textarea
                  id="assign-remarks"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Optional notes for the employee"
                  rows={3}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDrawerOpen(false)}>
                Cancel
              </Button>
              {assignMode === 'inventory' ? (
                <Button
                  type="button"
                  disabled={selected.length === 0 || assign.isPending || !resolvedEmployeeId}
                  onClick={() => assign.mutate()}
                >
                  Assign Selected ({selected.length})
                </Button>
              ) : (
                <Button
                  type="button"
                  disabled={!customReady || assignCustom.isPending || !resolvedEmployeeId}
                  onClick={() => assignCustom.mutate()}
                >
                  Assign Custom Asset
                </Button>
              )}
            </div>
          </SheetBody>
        </SheetContent>
      </Sheet>
    </>
  );

  if (embedded) return <div className="space-y-4">{content}</div>;

  return (
    <LifecycleOpsShell
      title="Onboarding — Assign Assets"
      actions={
        resolvedEmployeeId ? (
          <Button type="button" variant="outline" onClick={clearSelection}>
            Change employee
          </Button>
        ) : undefined
      }
    >
      {content}
    </LifecycleOpsShell>
  );
}

function SummaryCard({
  icon,
  label,
  value,
  tone,
}: {
  icon: ReactNode;
  label: string;
  value: number | string;
  tone: 'slate' | 'amber' | 'green' | 'blue';
}) {
  return <MetricCard icon={icon} label={label} value={value} tone={tone as MetricTone} />;
}
