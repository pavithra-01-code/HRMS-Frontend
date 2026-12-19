import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ClipboardCheck, FolderTree, MessageSquare, Package, Plus, UserCheck } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';

import { CompactFormSheet, CompactSummaryCard } from '@/components/common/CompactFormSheet';
import { MetricCard, type MetricTone } from '@/components/common/MetricCard';
import { TableRowIconActions } from '@/components/common/EditDeleteIconButtons';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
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
import { Textarea } from '@/components/ui/textarea';
import { LifecycleOpsShell } from '@/modules/lifecycle-ops/components/LifecycleOpsShell';
import { dayLabel, lifecycleTone } from '@/modules/lifecycle-ops/utils/status';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  assetKeys,
  assetsApi,
  type AssetCategory,
  type AssetRow,
  type AssetUpsert,
} from '@/services/hrms/assets';
import { notify } from '@/services/notification/toast.service';

export type AssetSection =
  | 'dashboard'
  | 'register'
  | 'categories'
  | 'requests'
  | 'approvals'
  | 'fulfilment'
  | 'allocations'
  | 'returns';

const META: Record<AssetSection, { title: string; description: string }> = {
  dashboard: {
    title: 'Asset Dashboard',
    description: 'Stock, allocations, and open asset requests.',
  },
  register: {
    title: 'Asset Register',
    description: 'Company hardware, accessories, and licenses.',
  },
  categories: {
    title: 'Asset Categories',
    description: 'Category rules used when requesting and allocating assets.',
  },
  requests: {
    title: 'Asset Requests',
    description: 'Employee and HR asset requests.',
  },
  approvals: {
    title: 'Asset Approvals',
    description: 'Approve or reject pending asset requests.',
  },
  fulfilment: {
    title: 'Fulfilment',
    description: 'Allocate stock or follow up on waiting lines.',
  },
  allocations: {
    title: 'Assignment History',
    description: 'Current and past allocations.',
  },
  returns: {
    title: 'Return Requests',
    description: 'Approve, reject, or receive returned assets.',
  },
};

function blankAsset(categoryId?: number): AssetUpsert {
  return {
    itemType: 'Asset',
    assetCategoryId: categoryId ?? 0,
    assetName: '',
    isLicensed: false,
    assetStatus: 'Available',
    assetCondition: 'New',
  };
}

export default function AssetsDeskPage({ section }: { section: AssetSection }) {
  const meta = META[section];
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [categoryOpen, setCategoryOpen] = useState<Partial<AssetCategory> | null>(null);
  const [assetOpen, setAssetOpen] = useState<(AssetUpsert & { assetId?: number }) | null>(null);
  const [decisionId, setDecisionId] = useState<number | null>(null);
  const [decisionNote, setDecisionNote] = useState('');
  const [followId, setFollowId] = useState<number | null>(null);
  const [followNote, setFollowNote] = useState('');
  const [allocateLine, setAllocateLine] = useState<{
    itemId: number;
    assetId: string;
  } | null>(null);

  const access = useQuery({ queryKey: assetKeys.access, queryFn: assetsApi.access });
  const lookups = useQuery({ queryKey: assetKeys.lookups, queryFn: assetsApi.lookups });
  const kpis = useQuery({
    queryKey: assetKeys.kpis,
    queryFn: assetsApi.kpis,
    enabled: section === 'dashboard',
  });
  const categories = useQuery({
    queryKey: assetKeys.categories,
    queryFn: assetsApi.categories,
    enabled: section === 'categories' || section === 'register',
  });
  const register = useQuery({
    queryKey: assetKeys.register({ search }),
    queryFn: () => assetsApi.assets({ searchTerm: search || undefined }),
    enabled: section === 'register' || section === 'fulfilment',
  });
  const requests = useQuery({
    queryKey: assetKeys.requests({ section, search }),
    queryFn: () =>
      assetsApi.requests({
        searchTerm: search || undefined,
        approvalQueueOnly: section === 'approvals',
      }),
    enabled: section === 'dashboard' || section === 'requests' || section === 'approvals',
  });
  const fulfilment = useQuery({
    queryKey: assetKeys.fulfilment(false),
    queryFn: () => assetsApi.fulfilment(false),
    enabled: section === 'fulfilment',
  });
  const allocations = useQuery({
    queryKey: assetKeys.allocations({ search }),
    queryFn: () => assetsApi.allocations({ searchTerm: search || undefined }),
    enabled: section === 'allocations',
  });
  const returns = useQuery({
    queryKey: assetKeys.returns,
    queryFn: assetsApi.returns,
    enabled: section === 'returns',
  });

  const availableAssets = useMemo(
    () => (register.data?.items ?? []).filter((row) => row.assetStatus === 'Available'),
    [register.data],
  );

  const refresh = () => queryClient.invalidateQueries({ queryKey: assetKeys.all });

  const saveCategory = useMutation({
    mutationFn: () => {
      if (!categoryOpen?.categoryName?.trim()) throw new Error('Category name is required.');
      return assetsApi.saveCategory(categoryOpen.assetCategoryId ?? null, {
        assetCategoryId: categoryOpen.assetCategoryId ?? 0,
        categoryName: categoryOpen.categoryName,
        categoryCode: categoryOpen.categoryCode,
        description: categoryOpen.description,
        itemType: categoryOpen.itemType || 'Asset',
        responsibleDepartmentId: categoryOpen.responsibleDepartmentId,
        responsibleRole: categoryOpen.responsibleRole,
        codePrefix: categoryOpen.codePrefix,
        defaultAssetLifeMonths: categoryOpen.defaultAssetLifeMonths,
        requiresSerialNumber: categoryOpen.requiresSerialNumber ?? true,
        isLicensable: categoryOpen.isLicensable ?? false,
        requiresAcknowledgement: categoryOpen.requiresAcknowledgement ?? true,
        requiresReturnOnExit: categoryOpen.requiresReturnOnExit ?? true,
        isActive: categoryOpen.isActive ?? true,
      });
    },
    onSuccess: async () => {
      notify.success('Category saved');
      setCategoryOpen(null);
      await refresh();
    },
    onError: (error) => notify.error(error, 'Save failed'),
  });

  const saveAsset = useMutation({
    mutationFn: () => {
      if (!assetOpen?.assetName.trim() || !assetOpen.assetCategoryId) {
        throw new Error('Asset name and category are required.');
      }
      const { assetId, ...body } = assetOpen;
      return assetsApi.saveAsset(assetId ?? null, body);
    },
    onSuccess: async () => {
      notify.success('Asset saved');
      setAssetOpen(null);
      await refresh();
    },
    onError: (error) => notify.error(error, 'Save failed'),
  });

  const decide = useMutation({
    mutationFn: (action: 'approve' | 'reject') => {
      if (!decisionId) throw new Error('Select a request.');
      return action === 'approve'
        ? assetsApi.approve(decisionId, { remarks: decisionNote })
        : assetsApi.reject(decisionId, { rejectionReason: decisionNote || 'Rejected' });
    },
    onSuccess: async (_, action) => {
      notify.success(action === 'approve' ? 'Request approved' : 'Request rejected');
      setDecisionId(null);
      setDecisionNote('');
      await refresh();
    },
    onError: (error) => notify.error(error, 'Decision failed'),
  });

  const follow = useMutation({
    mutationFn: () => {
      if (!followId) throw new Error('Select a fulfilment line.');
      return assetsApi.followUp(followId, { followUpRemarks: followNote });
    },
    onSuccess: async () => {
      notify.success('Follow-up saved');
      setFollowId(null);
      setFollowNote('');
      await refresh();
    },
    onError: (error) => notify.error(error, 'Follow-up failed'),
  });

  const allocate = useMutation({
    mutationFn: () => {
      if (!allocateLine?.assetId) throw new Error('Select an available asset.');
      return assetsApi.allocate({
        assetRequestItemId: allocateLine.itemId,
        assetId: Number(allocateLine.assetId),
      });
    },
    onSuccess: async () => {
      notify.success('Asset allocated');
      setAllocateLine(null);
      await refresh();
    },
    onError: (error) => notify.error(error, 'Allocation failed'),
  });

  const returnAction = useMutation({
    mutationFn: ({
      id,
      action,
    }: {
      id: number;
      action: 'approve' | 'reject' | 'receive';
    }) => {
      if (action === 'approve') return assetsApi.approveReturn(id);
      if (action === 'reject') return assetsApi.rejectReturn(id, 'Return rejected');
      return assetsApi.receive(id, { returnStatus: 'Returned' });
    },
    onSuccess: async () => {
      notify.success('Return updated');
      await refresh();
    },
    onError: (error) => notify.error(error, 'Return update failed'),
  });

  const canManage = Boolean(access.data?.canManageAssets);
  const canApprove = Boolean(access.data?.canApprove);
  const canAllocate = Boolean(access.data?.canAllocate);

  return (
    <LifecycleOpsShell
      title={meta.title}
      description={meta.description}
      actions={
        section === 'categories' && canManage ? (
          <Button type="button" onClick={() => setCategoryOpen({ categoryName: '', itemType: 'Asset', isActive: true })}>
            <Plus />
            Add category
          </Button>
        ) : section === 'register' && canManage ? (
          <Button type="button" onClick={() => setAssetOpen(blankAsset(lookups.data?.categories[0]?.id))}>
            <Plus />
            Add asset
          </Button>
        ) : null
      }
    >
      {section === 'dashboard' ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi label="Total assets" value={kpis.data?.totalAssets} toneIndex={0} />
          <Kpi label="Available" value={kpis.data?.available} toneIndex={1} />
          <Kpi label="Allocated" value={kpis.data?.allocated} toneIndex={2} />
          <Kpi label="Pending approval" value={kpis.data?.pendingApproval} toneIndex={3} />
          <Kpi label="Awaiting stock" value={kpis.data?.awaitingStock} toneIndex={4} />
          <Kpi label="Pending acknowledgement" value={kpis.data?.pendingAcknowledgement} toneIndex={5} />
          <Kpi label="Accessories" value={kpis.data?.totalAccessories} toneIndex={6} />
          <Kpi label="Licenses expiring" value={kpis.data?.licensesExpiringSoon} toneIndex={7} />
        </div>
      ) : null}

      {section !== 'dashboard' && section !== 'categories' ? (
        <div className="flex flex-wrap items-end gap-2 rounded-lg border p-3">
          <div className="space-y-1">
            <Label>Search</Label>
            <Input className="w-64" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
      ) : null}

      {section === 'categories' ? (
        <Rows
          loading={categories.isLoading}
          error={categories.error}
          empty="No asset categories yet."
          items={categories.data?.items ?? []}
          id={(row) => String(row.assetCategoryId)}
          title={(row) => `${row.categoryName} · ${row.categoryCode}`}
          detail={(row) =>
            `${row.itemType} · ${row.availableCount} available of ${row.assetCount}`
          }
          status={(row) => (row.isActive ? 'Active' : 'Inactive')}
          action={
            canManage
              ? (row) => (
                  <TableRowIconActions
                    onView={() => setCategoryOpen(row)}
                    onEdit={() => setCategoryOpen(row)}
                  />
                )
              : undefined
          }
        />
      ) : null}

      {section === 'register' ? (
        <Rows
          loading={register.isLoading}
          error={register.error}
          empty="No assets in the register."
          items={register.data?.items ?? []}
          id={(row) => String(row.assetId)}
          title={(row) => `${row.assetName} · ${row.assetCode}`}
          detail={(row) =>
            `${row.categoryName} · ${row.serialNumber || 'No serial'} · ${row.assignedEmployee || 'Unassigned'}`
          }
          status={(row) => row.assetStatus}
          action={
            canManage
              ? (row) => (
                  <TableRowIconActions
                    onView={() => openAsset(row)}
                    onEdit={() => openAsset(row)}
                  />
                )
              : undefined
          }
        />
      ) : null}

      {section === 'dashboard' || section === 'requests' || section === 'approvals' ? (
        <Rows
          loading={requests.isLoading}
          error={requests.error}
          empty={section === 'approvals' ? 'No requests waiting for approval.' : 'No asset requests.'}
          items={requests.data?.items ?? []}
          id={(row) => String(row.assetRequestId)}
          title={(row) => `${row.requestNumber} · ${row.employeeName}`}
          detail={(row) =>
            `${row.requestedQuantity} requested · ${row.allocatedQuantity} allocated · ${dayLabel(row.requestedDate)}`
          }
          status={(row) => row.requestStatus}
          action={
            canApprove && (section === 'approvals' || section === 'requests')
              ? (row) => (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setDecisionId(row.assetRequestId);
                      setDecisionNote('');
                    }}
                  >
                    Review
                  </Button>
                )
              : undefined
          }
        />
      ) : null}

      {section === 'fulfilment' ? (
        <Rows
          loading={fulfilment.isLoading}
          error={fulfilment.error}
          empty="No fulfilment lines."
          items={fulfilment.data?.items ?? []}
          id={(row) => String(row.assetRequestItemId)}
          title={(row) => `${row.requestNumber} · ${row.employeeName}`}
          detail={(row) =>
            `${row.categoryName} · ${row.pendingQuantity} pending · ${row.availableQuantity} in stock · ${row.ageingDays}d`
          }
          status={(row) => row.fulfilmentStatus}
          action={(row) => (
            <div className="flex gap-2">
              {canAllocate && row.availableQuantity > 0 ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setAllocateLine({ itemId: row.assetRequestItemId, assetId: '' })}
                >
                  Allocate
                </Button>
              ) : null}
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setFollowId(row.assetRequestItemId);
                  setFollowNote(row.followUpRemarks ?? '');
                }}
              >
                Follow up
              </Button>
            </div>
          )}
        />
      ) : null}

      {section === 'allocations' ? (
        <Rows
          loading={allocations.isLoading}
          error={allocations.error}
          empty="No allocations yet."
          items={allocations.data?.items ?? []}
          id={(row) => String(row.assetAllocationId)}
          title={(row) => `${row.assetName} · ${row.assetCode}`}
          detail={(row) => `${row.employeeName} · ${dayLabel(row.allocatedDate)}`}
          status={(row) => row.allocationStatus}
        />
      ) : null}

      {section === 'returns' ? (
        <Rows
          loading={returns.isLoading}
          error={returns.error}
          empty="No return requests."
          items={returns.data?.items ?? []}
          id={(row) => String(row.assetAllocationId)}
          title={(row) => `${row.assetName} · ${row.employeeName}`}
          detail={(row) => row.returnRequestReason || dayLabel(row.returnRequestDate)}
          status={(row) => row.allocationStatus}
          action={
            canAllocate
              ? (row) => (
                  <div className="flex flex-wrap gap-2">
                    {row.allocationStatus === 'ReturnRequested' ? (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() =>
                            returnAction.mutate({ id: row.assetAllocationId, action: 'approve' })
                          }
                        >
                          Approve
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            returnAction.mutate({ id: row.assetAllocationId, action: 'reject' })
                          }
                        >
                          Reject
                        </Button>
                      </>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() =>
                          returnAction.mutate({ id: row.assetAllocationId, action: 'receive' })
                        }
                      >
                        Receive
                      </Button>
                    )}
                  </div>
                )
              : undefined
          }
        />
      ) : null}

      <CompactFormSheet
        open={categoryOpen !== null}
        onOpenChange={(open) => !open && setCategoryOpen(null)}
        title={categoryOpen?.assetCategoryId ? 'Edit category' : 'Add category'}
        width="md"
        summary={
          <CompactSummaryCard
            icon={<FolderTree className="size-5" />}
            title={categoryOpen?.categoryName || 'Asset category'}
            subtitle={categoryOpen?.itemType || 'Asset'}
          />
        }
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setCategoryOpen(null)}>
              Cancel
            </Button>
            <Button type="button" disabled={saveCategory.isPending} onClick={() => saveCategory.mutate()}>
              Save Changes
            </Button>
          </>
        }
      >
        <div className="grid gap-3">
          <Field label="Name">
            <Input
              value={categoryOpen?.categoryName ?? ''}
              onChange={(e) => setCategoryOpen((current) => ({ ...current, categoryName: e.target.value }))}
            />
          </Field>
          <Field label="Type">
            <Select
              value={categoryOpen?.itemType || 'Asset'}
              onValueChange={(itemType) => setCategoryOpen((current) => ({ ...current, itemType }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(lookups.data?.itemTypes ?? ['Asset', 'Accessory']).map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Description">
            <Textarea
              value={categoryOpen?.description ?? ''}
              onChange={(e) => setCategoryOpen((current) => ({ ...current, description: e.target.value }))}
            />
          </Field>
        </div>
      </CompactFormSheet>

      <CompactFormSheet
        open={assetOpen !== null}
        onOpenChange={(open) => !open && setAssetOpen(null)}
        title={assetOpen?.assetId ? 'Edit asset' : 'Add asset'}
        width="md"
        summary={
          <CompactSummaryCard
            icon={<Package className="size-5" />}
            title={assetOpen?.assetName || 'Asset'}
            subtitle={assetOpen?.assetStatus}
          />
        }
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setAssetOpen(null)}>
              Cancel
            </Button>
            <Button type="button" disabled={saveAsset.isPending} onClick={() => saveAsset.mutate()}>
              Save Changes
            </Button>
          </>
        }
      >
        {assetOpen ? (
          <div className="grid gap-3">
            <Field label="Name">
              <Input
                value={assetOpen.assetName}
                onChange={(e) => setAssetOpen({ ...assetOpen, assetName: e.target.value })}
              />
            </Field>
            <Field label="Category">
              <Select
                value={assetOpen.assetCategoryId ? String(assetOpen.assetCategoryId) : '__none'}
                onValueChange={(value) =>
                  setAssetOpen({ ...assetOpen, assetCategoryId: value === '__none' ? 0 : Number(value) })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">Select…</SelectItem>
                  {(lookups.data?.categories ?? []).map((category) => (
                    <SelectItem key={category.id} value={String(category.id)}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Serial">
              <Input
                value={assetOpen.serialNumber ?? ''}
                onChange={(e) => setAssetOpen({ ...assetOpen, serialNumber: e.target.value })}
              />
            </Field>
            <Field label="Status">
              <Select
                value={assetOpen.assetStatus}
                onValueChange={(assetStatus) => setAssetOpen({ ...assetOpen, assetStatus })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(lookups.data?.statuses ?? []).map((status) => (
                    <SelectItem key={status} value={status}>
                      {status}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
        ) : null}
      </CompactFormSheet>

      <CompactFormSheet
        open={decisionId !== null}
        onOpenChange={(open) => !open && setDecisionId(null)}
        title="Review asset request"
        width="md"
        summary={
          <CompactSummaryCard
            icon={<ClipboardCheck className="size-5" />}
            title="Asset request"
            subtitle="Approve or reject with remarks"
          />
        }
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => decide.mutate('reject')}>
              Reject
            </Button>
            <Button type="button" disabled={decide.isPending} onClick={() => decide.mutate('approve')}>
              Approve
            </Button>
          </>
        }
      >
        <Field label="Remarks">
          <Textarea value={decisionNote} onChange={(e) => setDecisionNote(e.target.value)} />
        </Field>
      </CompactFormSheet>

      <CompactFormSheet
        open={followId !== null}
        onOpenChange={(open) => !open && setFollowId(null)}
        title="Follow up"
        width="md"
        summary={
          <CompactSummaryCard
            icon={<MessageSquare className="size-5" />}
            title="Follow up"
            subtitle="Notes for this asset request"
          />
        }
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setFollowId(null)}>
              Cancel
            </Button>
            <Button type="button" disabled={follow.isPending} onClick={() => follow.mutate()}>
              Save Changes
            </Button>
          </>
        }
      >
        <Field label="Notes">
          <Textarea value={followNote} onChange={(e) => setFollowNote(e.target.value)} />
        </Field>
      </CompactFormSheet>

      <CompactFormSheet
        open={allocateLine !== null}
        onOpenChange={(open) => !open && setAllocateLine(null)}
        title="Allocate asset"
        width="md"
        summary={
          <CompactSummaryCard
            icon={<UserCheck className="size-5" />}
            title="Allocate asset"
            subtitle="Pick stock to assign to the request"
          />
        }
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setAllocateLine(null)}>
              Cancel
            </Button>
            <Button type="button" disabled={allocate.isPending} onClick={() => allocate.mutate()}>
              Allocate
            </Button>
          </>
        }
      >
        <Field label="Available asset">
          <Select
            value={allocateLine?.assetId || '__none'}
            onValueChange={(value) =>
              setAllocateLine((current) => (current ? { ...current, assetId: value === '__none' ? '' : value } : current))
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Select" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none">Select…</SelectItem>
              {availableAssets.map((asset) => (
                <SelectItem key={asset.assetId} value={String(asset.assetId)}>
                  {asset.assetName} · {asset.assetCode}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </CompactFormSheet>
    </LifecycleOpsShell>
  );

  function openAsset(row: AssetRow) {
    setAssetOpen({
      ...blankAsset(row.assetCategoryId),
      assetId: row.assetId,
      assetName: row.assetName,
      serialNumber: row.serialNumber ?? '',
      assetStatus: row.assetStatus,
      isLicensed: row.isLicensed,
    });
  }
}

const KPI_TONE_CYCLE: MetricTone[] = ['info', 'violet', 'warning', 'success'];

function Kpi({ label, value, toneIndex = 0 }: { label: string; value?: number; toneIndex?: number }) {
  return (
    <MetricCard
      label={label}
      value={value ?? '—'}
      tone={KPI_TONE_CYCLE[toneIndex % KPI_TONE_CYCLE.length]}
    />
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

function Rows<T>({
  loading,
  error,
  empty,
  items,
  id,
  title,
  detail,
  status,
  action,
}: {
  loading: boolean;
  error: unknown;
  empty: string;
  items: T[];
  id: (row: T) => string;
  title: (row: T) => string;
  detail: (row: T) => string;
  status: (row: T) => string;
  action?: (row: T) => ReactNode;
}) {
  if (loading) return <LoadingState variant="rows" />;
  if (error) {
    return (
      <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
        {getErrorMessage(error)}
      </p>
    );
  }
  if (items.length === 0) return <EmptyState title={empty} />;
  return (
    <ul className="divide-y rounded-lg border">
      {items.map((row) => (
        <li key={id(row)} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <p className="font-medium">{title(row)}</p>
            <p className="text-sm text-muted-foreground">{detail(row)}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge label={status(row)} tone={lifecycleTone(status(row))} />
            {action?.(row)}
          </div>
        </li>
      ))}
    </ul>
  );
}
