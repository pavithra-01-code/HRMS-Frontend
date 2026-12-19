import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import { CheckCircle2, FolderTree, Plus, XCircle } from 'lucide-react';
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
import { Textarea } from '@/components/ui/textarea';
import { LifecycleOpsShell } from '@/modules/lifecycle-ops/components/LifecycleOpsShell';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  lookupCategoriesApi,
  lookupCategoryKeys,
  type LookupCategoryListDto,
  type LookupCategoryWriteDto,
} from '@/services/hrms/lookupCategories';
import { notify } from '@/services/notification/toast.service';
import type { Option } from '@/types/common/common.types';

const column = createColumnHelper<LookupCategoryListDto>();

const STATUS_OPTIONS: Option[] = [
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
];

const blank = (): LookupCategoryWriteDto & { id?: string } => ({
  code: '',
  name: '',
  description: '',
  isActive: true,
});

export default function LookupCategoriesPage() {
  const queryClient = useQueryClient();
  const [query, setQuery] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [status, setStatus] = useState<string>();
  const [form, setForm] = useState<(LookupCategoryWriteDto & { id?: string }) | null>(null);
  const [readOnly, setReadOnly] = useState(false);

  const list = useQuery({
    queryKey: lookupCategoryKeys.list({ pageNumber: 1, pageSize: 200 }),
    queryFn: () => lookupCategoriesApi.list({ pageNumber: 1, pageSize: 200 }),
  });

  const save = useMutation({
    mutationFn: (body: LookupCategoryWriteDto & { id?: string }) => {
      if (!body.code.trim() || !body.name.trim()) throw new Error('Code and name are required.');
      const { id, ...dto } = body;
      return id ? lookupCategoriesApi.update(id, dto) : lookupCategoriesApi.create(dto);
    },
    onSuccess: async () => {
      notify.success('Lookup category saved');
      setForm(null);
      setReadOnly(false);
      await queryClient.invalidateQueries({ queryKey: lookupCategoryKeys.all });
    },
    onError: (error) => notify.error(error, 'Save failed'),
  });

  const remove = useMutation({
    mutationFn: lookupCategoriesApi.remove,
    onSuccess: async () => {
      notify.success('Lookup category deleted');
      await queryClient.invalidateQueries({ queryKey: lookupCategoryKeys.all });
    },
    onError: (error) => notify.error(error, 'Delete failed'),
  });

  const restore = useMutation({
    mutationFn: lookupCategoriesApi.restore,
    onSuccess: async () => {
      notify.success('Lookup category restored');
      await queryClient.invalidateQueries({ queryKey: lookupCategoryKeys.all });
    },
    onError: (error) => notify.error(error, 'Restore failed'),
  });

  const openForm = async (row: LookupCategoryListDto, mode: 'view' | 'edit') => {
    try {
      const detail = await lookupCategoriesApi.get(row.id);
      setReadOnly(mode === 'view');
      setForm({
        id: detail.id,
        code: detail.code,
        name: detail.name,
        description: detail.description ?? '',
        isActive: detail.isActive,
      });
    } catch (error) {
      notify.error(error, 'Could not load category');
    }
  };

  const rows = list.data?.items ?? [];
  const activeCount = rows.filter((row) => row.isActive).length;
  const inactiveCount = rows.length - activeCount;
  const needle = query.trim().toLowerCase();
  const visible = rows.filter((row) => {
    const matchesStatus = !status || (status === 'true' ? row.isActive : !row.isActive);
    const matchesQuery =
      !needle || `${row.code} ${row.name}`.toLowerCase().includes(needle);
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
        header: 'Category Code',
        meta: { label: 'Category Code' },
        enableHiding: false,
        cell: ({ getValue }) => <span className="font-medium">{getValue()}</span>,
      }),
      column.accessor('name', {
        header: 'Category Name',
        meta: { label: 'Category Name' },
        cell: ({ getValue }) => getValue(),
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
          <div className="flex items-center justify-end gap-2">
            <TableRowIconActions
              onView={() => void openForm(original, 'view')}
              onEdit={() => void openForm(original, 'edit')}
              onDelete={
                original.isActive
                  ? () => {
                      if (window.confirm('Delete this lookup category?')) remove.mutate(original.id);
                    }
                  : undefined
              }
              deleteDisabled={remove.isPending}
            />
            {!original.isActive ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={restore.isPending}
                onClick={() => restore.mutate(original.id)}
              >
                Restore
              </Button>
            ) : null}
          </div>
        ),
      }),
    ],
    [remove.isPending, restore.isPending],
  );

  return (
    <LifecycleOpsShell
      title="Lookup Categories"
      description="Define and manage master categories used across the application for dropdowns and lists."
      actions={
        <Button
          type="button"
          onClick={() => {
            setReadOnly(false);
            setForm(blank());
          }}
        >
          <Plus className="size-4" />
          Add Category
        </Button>
      }
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <MetricCard label="Total Categories" value={String(rows.length)} note="All categories" tone="violet" icon={FolderTree} />
        <MetricCard label="Active" value={String(activeCount)} note="In use" tone="success" icon={CheckCircle2} />
        <MetricCard label="Inactive" value={String(inactiveCount)} note="Disabled" tone="warning" icon={XCircle} />
      </div>

      {list.isError ? <PageNotice tone="danger">{getErrorMessage(list.error)}</PageNotice> : null}

      <section className="space-y-3 rounded-2xl border bg-card p-4 sm:p-5">
        <DataTable
          columns={columns}
          data={visible}
          isLoading={list.isLoading}
          isFetching={list.isFetching}
          getRowId={(row) => row.id}
          empty={
            <EmptyState
              title="No lookup categories"
              description="Add a category to start defining dropdown values."
            />
          }
          toolbar={(table) => (
            <DataTableToolbar
              table={table}
              search={
                <SearchInput
                  key={searchKey}
                  onSearch={setQuery}
                  placeholder="Search categories..."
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
        title={readOnly ? 'View category' : form?.id ? 'Edit category' : 'Add category'}
        description="Categories group shared dropdown values used across HR forms."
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
              <Button
                type="button"
                onClick={() => setReadOnly(false)}
              >
                Edit
              </Button>
            )}
          </>
        }
      >
        {form ? (
          <div className="grid gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="lc-code">Category code *</Label>
              <Input
                id="lc-code"
                value={form.code}
                disabled={readOnly || Boolean(form.id)}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                placeholder="e.g. EMP_TYPE"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lc-name">Category name *</Label>
              <Input
                id="lc-name"
                value={form.name}
                disabled={readOnly}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Employee Type"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lc-desc">Description</Label>
              <Textarea
                id="lc-desc"
                value={form.description ?? ''}
                disabled={readOnly}
                rows={4}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Optional description"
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
