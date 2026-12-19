import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import { CheckCircle2, ListTree, Plus, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';

import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { TableRowIconActions } from '@/components/common/EditDeleteIconButtons';
import { FilterPanel } from '@/components/common/FilterPanel';
import { FilterSelect } from '@/components/common/FilterSelect';
import { MetricCard } from '@/components/common/MetricCard';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { PageNotice } from '@/components/feedback/PageNotice';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { LifecycleOpsShell } from '@/modules/lifecycle-ops/components/LifecycleOpsShell';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { lookupCategoriesApi, lookupCategoryKeys } from '@/services/hrms/lookupCategories';
import { workplaceApi, workplaceKeys, type LookupValueRow } from '@/services/hrms/workplace';
import { notify } from '@/services/notification/toast.service';
import type { Option } from '@/types/common/common.types';

const column = createColumnHelper<LookupValueRow>();

const STATUS_OPTIONS: Option[] = [
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
];

type ValueForm = {
  id?: string;
  categoryId: string;
  code: string;
  name: string;
  displayOrder: number;
  isActive: boolean;
};

const blank = (categoryId = ''): ValueForm => ({
  categoryId,
  code: '',
  name: '',
  displayOrder: 0,
  isActive: true,
});

export default function LookupValuesPage() {
  const queryClient = useQueryClient();
  const [query, setQuery] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [status, setStatus] = useState<string>();
  const [categoryId, setCategoryId] = useState<string>('');
  const [form, setForm] = useState<ValueForm | null>(null);
  const [readOnly, setReadOnly] = useState(false);

  const categories = useQuery({
    queryKey: lookupCategoryKeys.list({ pageNumber: 1, pageSize: 200 }),
    queryFn: () => lookupCategoriesApi.list({ pageNumber: 1, pageSize: 200 }),
  });

  const activeCategories = (categories.data?.items ?? []).filter((row) => row.isActive);
  const selectedCategoryId = categoryId || activeCategories[0]?.id || '';

  const list = useQuery({
    queryKey: [...workplaceKeys.all, 'lookup-values', selectedCategoryId],
    queryFn: () => workplaceApi.lookupValues(selectedCategoryId || undefined),
    enabled: Boolean(selectedCategoryId) || activeCategories.length === 0,
  });

  const save = useMutation({
    mutationFn: (body: ValueForm) => {
      if (!body.categoryId) throw new Error('Select a category.');
      if (!body.code.trim() || !body.name.trim()) throw new Error('Code and name are required.');
      return workplaceApi.saveLookupValue(body.id ?? null, {
        categoryId: body.categoryId,
        code: body.code.trim(),
        name: body.name.trim(),
        displayOrder: Number(body.displayOrder) || 0,
        isActive: body.isActive,
      });
    },
    onSuccess: async () => {
      notify.success('Lookup value saved');
      setForm(null);
      setReadOnly(false);
      await queryClient.invalidateQueries({ queryKey: workplaceKeys.all });
    },
    onError: (error) => notify.error(error, 'Save failed'),
  });

  const rows = list.data?.items ?? [];
  const activeCount = rows.filter((row) => row.isActive).length;
  const inactiveCount = rows.length - activeCount;
  const needle = query.trim().toLowerCase();
  const visible = rows.filter((row) => {
    const matchesStatus = !status || (status === 'true' ? row.isActive : !row.isActive);
    const matchesQuery =
      !needle ||
      `${row.code} ${row.name} ${row.categoryName} ${row.displayOrder}`.toLowerCase().includes(needle);
    return matchesStatus && matchesQuery;
  });

  const columns = useMemo(
    () => [
      column.display({
        id: 'index',
        header: '#',
        meta: { label: '#' },
        enableHiding: false,
        cell: ({ row }) => row.index + 1,
      }),
      column.accessor('code', {
        header: 'Value Code',
        meta: { label: 'Value Code' },
        enableHiding: false,
        cell: ({ getValue }) => <span className="font-medium">{getValue()}</span>,
      }),
      column.accessor('name', {
        header: 'Value Name',
        meta: { label: 'Value Name' },
      }),
      column.accessor('displayOrder', {
        header: 'Display Order',
        meta: { label: 'Display Order' },
        cell: ({ getValue }) => <span className="tabular-nums">{getValue()}</span>,
      }),
      column.accessor('isActive', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => (
          <StatusBadge
            label={getValue() ? 'Active' : 'Inactive'}
            tone={getValue() ? 'success' : 'warning'}
          />
        ),
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { label: 'Actions', headerClassName: 'text-right', cellClassName: 'text-right' },
        enableSorting: false,
        cell: ({ row: { original } }) => (
          <TableRowIconActions
            onView={() => {
              setReadOnly(true);
              setForm({
                id: original.id,
                categoryId: original.categoryId,
                code: original.code,
                name: original.name,
                displayOrder: original.displayOrder,
                isActive: original.isActive,
              });
            }}
            onEdit={() => {
              setReadOnly(false);
              setForm({
                id: original.id,
                categoryId: original.categoryId,
                code: original.code,
                name: original.name,
                displayOrder: original.displayOrder,
                isActive: original.isActive,
              });
            }}
            onDelete={() => {
              if (!window.confirm('Deactivate this lookup value?')) return;
              void workplaceApi
                .saveLookupValue(original.id, {
                  categoryId: original.categoryId,
                  code: original.code,
                  name: original.name,
                  displayOrder: original.displayOrder,
                  isActive: false,
                })
                .then(async () => {
                  notify.success('Lookup value deactivated');
                  await queryClient.invalidateQueries({ queryKey: workplaceKeys.all });
                })
                .catch((error) => notify.error(error, 'Delete failed'));
            }}
          />
        ),
      }),
    ],
    [queryClient],
  );

  return (
    <LifecycleOpsShell
      title="Lookup Values"
      description="Manage values under a lookup category."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={selectedCategoryId || '__none'}
            onValueChange={(value) => setCategoryId(value === '__none' ? '' : value)}
          >
            <SelectTrigger className="w-[14rem]" aria-label="Category">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              {activeCategories.length === 0 ? (
                <SelectItem value="__none">No categories</SelectItem>
              ) : (
                activeCategories.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.name}
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
          <Button
            type="button"
            disabled={!selectedCategoryId}
            onClick={() => {
              setReadOnly(false);
              setForm(blank(selectedCategoryId));
            }}
          >
            <Plus className="size-4" />
            Add Value
          </Button>
        </div>
      }
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <MetricCard label="Total Values" value={String(rows.length)} note="In this category" tone="violet" icon={ListTree} />
        <MetricCard label="Active" value={String(activeCount)} note="Visible in forms" tone="success" icon={CheckCircle2} />
        <MetricCard label="Inactive" value={String(inactiveCount)} note="Hidden" tone="warning" icon={XCircle} />
      </div>

      {list.isError ? <PageNotice tone="danger">{getErrorMessage(list.error)}</PageNotice> : null}
      {categories.isError ? (
        <PageNotice tone="danger">{getErrorMessage(categories.error)}</PageNotice>
      ) : null}

      <section className="space-y-3 rounded-2xl border bg-card p-4 sm:p-5">
        <DataTable
          columns={columns}
          data={visible}
          isLoading={list.isLoading || categories.isLoading}
          isFetching={list.isFetching}
          getRowId={(row) => row.id}
          empty={
            <EmptyState
              title="No lookup values"
              description={
                selectedCategoryId
                  ? 'Add a value for this category.'
                  : 'Create a lookup category first, then add values.'
              }
            />
          }
          toolbar={(table) => (
            <DataTableToolbar
              table={table}
              search={
                <SearchInput
                  key={searchKey}
                  onSearch={setQuery}
                  placeholder="Search values..."
                />
              }
              filters={
                <FilterPanel
                  activeCount={status ? 1 : 0}
                  onReset={() => {
                    setStatus(undefined);
                    setQuery('');
                    setSearchKey((key) => key + 1);
                  }}
                >
                  <FilterSelect
                    label="Status"
                    value={status}
                    options={STATUS_OPTIONS}
                    onChange={setStatus}
                  />
                </FilterPanel>
              }
            />
          )}
        />
      </section>

      <CompactFormSheet
        open={form !== null}
        onOpenChange={(open) => {
          if (!open) {
            setForm(null);
            setReadOnly(false);
          }
        }}
        title={readOnly ? 'View value' : form?.id ? 'Edit value' : 'Add value'}
        description="Values appear in dropdowns that use this category."
        width="md"
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setForm(null);
                setReadOnly(false);
              }}
            >
              {readOnly ? 'Close' : 'Cancel'}
            </Button>
            {!readOnly ? (
              <Button
                type="button"
                disabled={save.isPending || !form}
                onClick={() => form && save.mutate(form)}
              >
                {save.isPending ? 'Saving…' : 'Save'}
              </Button>
            ) : (
              <Button type="button" onClick={() => setReadOnly(false)}>
                Edit
              </Button>
            )}
          </>
        }
      >
        {form ? (
          <div className="grid gap-3">
            <div className="space-y-1.5">
              <Label>Category *</Label>
              <Select
                value={form.categoryId || '__none'}
                disabled={readOnly}
                onValueChange={(value) =>
                  setForm({ ...form, categoryId: value === '__none' ? '' : value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">Select category</SelectItem>
                  {activeCategories.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lv-code">Value code *</Label>
              <Input
                id="lv-code"
                value={form.code}
                disabled={readOnly}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                placeholder="e.g. FULL_TIME"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lv-name">Value name *</Label>
              <Input
                id="lv-name"
                value={form.name}
                disabled={readOnly}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Full Time"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lv-order">Display order</Label>
              <Input
                id="lv-order"
                type="number"
                value={form.displayOrder}
                disabled={readOnly}
                onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) || 0 })}
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={form.isActive}
                disabled={readOnly}
                onCheckedChange={(checked) => setForm({ ...form, isActive: checked === true })}
              />
              Active
            </label>
          </div>
        ) : null}
      </CompactFormSheet>
    </LifecycleOpsShell>
  );
}
