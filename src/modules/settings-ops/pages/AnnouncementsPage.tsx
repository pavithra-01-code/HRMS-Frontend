import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import { CalendarClock, CheckCircle2, FileText, Megaphone, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';

import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { TableRowIconActions } from '@/components/common/EditDeleteIconButtons';
import { FilterPanel } from '@/components/common/FilterPanel';
import { FilterSelect } from '@/components/common/FilterSelect';
import { MetricCard } from '@/components/common/MetricCard';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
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
  workplaceApi,
  workplaceKeys,
  type AnnouncementRow,
  type AnnouncementWrite,
} from '@/services/hrms/workplace';
import { notify } from '@/services/notification/toast.service';
import type { Option } from '@/types/common/common.types';

const column = createColumnHelper<AnnouncementRow>();

const STATUS_OPTIONS: Option[] = [
  { value: 'Published', label: 'Published' },
  { value: 'Scheduled', label: 'Scheduled' },
  { value: 'Draft', label: 'Draft' },
];

const AUDIENCE_OPTIONS: Option[] = [
  { value: 'All', label: 'All Employees' },
  { value: 'Department', label: 'Department' },
  { value: 'Branch', label: 'Location / Branch' },
];

const STATUS_TONE: Record<string, StatusTone> = {
  Published: 'success',
  Scheduled: 'info',
  Draft: 'neutral',
};

type FormState = AnnouncementWrite & { id?: string };

const blank = (): FormState => ({
  title: '',
  body: '',
  isPinned: false,
  status: 'Published',
  publishFrom: '',
  publishTo: '',
  audienceType: 'All',
  targetDepartmentId: '',
  targetBranchId: '',
});

function formatDate(value?: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' });
}

function toLocalInput(value?: string | null) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function fromLocalInput(value?: string | null) {
  if (!value?.trim()) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export default function AnnouncementsPage() {
  const queryClient = useQueryClient();
  const [query, setQuery] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [status, setStatus] = useState<string>();
  const [audience, setAudience] = useState<string>();
  const [form, setForm] = useState<FormState | null>(null);
  const [readOnly, setReadOnly] = useState(false);

  const list = useQuery({
    queryKey: [...workplaceKeys.all, 'announcements-admin', status, audience, query],
    queryFn: () =>
      workplaceApi.announcements({
        pageNumber: 1,
        pageSize: 200,
        status,
        audience,
        searchTerm: query.trim() || undefined,
      }),
  });

  const lookups = useQuery({
    queryKey: [...workplaceKeys.all, 'lookups'],
    queryFn: workplaceApi.lookups,
  });

  const save = useMutation({
    mutationFn: (body: FormState) => {
      if (!body.title.trim() || !body.body.trim()) throw new Error('Title and body are required.');
      const { id, ...dto } = body;
      return workplaceApi.saveAnnouncement(id ?? null, {
        ...dto,
        publishFrom: fromLocalInput(dto.publishFrom),
        publishTo: fromLocalInput(dto.publishTo),
        targetDepartmentId: dto.audienceType === 'Department' ? dto.targetDepartmentId || null : null,
        targetBranchId: dto.audienceType === 'Branch' ? dto.targetBranchId || null : null,
      });
    },
    onSuccess: async () => {
      notify.success('Announcement saved');
      setForm(null);
      setReadOnly(false);
      await queryClient.invalidateQueries({ queryKey: [...workplaceKeys.all, 'announcements-admin'] });
      await queryClient.invalidateQueries({ queryKey: [...workplaceKeys.all, 'announcements'] });
    },
    onError: (error) => notify.error(error, 'Could not save announcement'),
  });

  const remove = useMutation({
    mutationFn: workplaceApi.deleteAnnouncement,
    onSuccess: async () => {
      notify.success('Announcement deleted');
      await queryClient.invalidateQueries({ queryKey: [...workplaceKeys.all, 'announcements-admin'] });
    },
    onError: (error) => notify.error(error, 'Could not delete announcement'),
  });

  const openForm = async (row: AnnouncementRow, mode: 'view' | 'edit') => {
    try {
      const detail = await workplaceApi.announcement(row.id);
      setReadOnly(mode === 'view');
      setForm({
        id: detail.id,
        title: detail.title,
        body: detail.body,
        isPinned: detail.isPinned,
        status: detail.status,
        publishFrom: toLocalInput(detail.publishFrom),
        publishTo: toLocalInput(detail.publishTo),
        audienceType: detail.audienceType || 'All',
        targetDepartmentId: detail.targetDepartmentId ?? '',
        targetBranchId: detail.targetBranchId ?? '',
      });
    } catch (error) {
      notify.error(error, 'Could not load announcement');
    }
  };

  const rows = list.data?.items ?? [];
  const summary = list.data?.summary ?? {
    total: rows.length,
    published: rows.filter((row) => row.status === 'Published').length,
    scheduled: rows.filter((row) => row.status === 'Scheduled').length,
    draft: rows.filter((row) => row.status === 'Draft').length,
  };

  const columns = useMemo(
    () => [
      column.display({
        id: 'index',
        header: '#',
        meta: { label: '#' },
        enableHiding: false,
        cell: ({ row }) => row.index + 1,
      }),
      column.accessor('title', {
        header: 'Title',
        meta: { label: 'Title' },
        enableHiding: false,
        cell: ({ getValue }) => <span className="font-medium">{getValue()}</span>,
      }),
      column.accessor('audienceLabel', {
        header: 'Audience',
        meta: { label: 'Audience' },
        cell: ({ getValue }) => getValue(),
      }),
      column.accessor('publishFrom', {
        header: 'Publish Date',
        meta: { label: 'Publish Date' },
        cell: ({ getValue }) => formatDate(getValue()),
      }),
      column.accessor('publishTo', {
        header: 'Expiry Date',
        meta: { label: 'Expiry Date' },
        cell: ({ getValue }) => formatDate(getValue()),
      }),
      column.accessor('status', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => (
          <StatusBadge label={getValue()} tone={STATUS_TONE[getValue()] ?? 'neutral'} />
        ),
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { label: 'Actions', headerClassName: 'text-right', cellClassName: 'text-right' },
        enableSorting: false,
        cell: ({ row: { original } }) => (
          <TableRowIconActions
            onView={() => void openForm(original, 'view')}
            onEdit={() => void openForm(original, 'edit')}
            onDelete={() => {
              if (window.confirm('Delete this announcement?')) remove.mutate(original.id);
            }}
            deleteDisabled={remove.isPending}
          />
        ),
      }),
    ],
    [remove.isPending],
  );

  const departments = lookups.data?.departments ?? [];
  const branches = lookups.data?.branches ?? [];

  return (
    <LifecycleOpsShell
      title="Announcements"
      description="Create and manage company-wide announcements for employees."
      actions={
        <Button
          type="button"
          onClick={() => {
            setReadOnly(false);
            setForm(blank());
          }}
        >
          <Plus className="size-4" />
          Create Announcement
        </Button>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total" value={String(summary.total)} note="All announcements" tone="violet" icon={Megaphone} />
        <MetricCard label="Published" value={String(summary.published)} note="Live" tone="success" icon={CheckCircle2} />
        <MetricCard label="Scheduled" value={String(summary.scheduled)} note="Upcoming" tone="info" icon={CalendarClock} />
        <MetricCard label="Draft" value={String(summary.draft)} note="Not published" tone="neutral" icon={FileText} />
      </div>

      {list.isError ? <PageNotice tone="danger">{getErrorMessage(list.error)}</PageNotice> : null}

      <section className="space-y-3 rounded-2xl border bg-card p-4 sm:p-5">
        <DataTable
          columns={columns}
          data={rows}
          isLoading={list.isLoading}
          isFetching={list.isFetching}
          getRowId={(row) => row.id}
          empty={
            <EmptyState
              title="No announcements"
              description="Create an announcement to notify employees."
            />
          }
          toolbar={(table) => (
            <DataTableToolbar
              table={table}
              search={
                <SearchInput
                  key={searchKey}
                  onSearch={setQuery}
                  placeholder="Search announcements..."
                />
              }
              filters={
                <FilterPanel
                  activeCount={Number(Boolean(status)) + Number(Boolean(audience))}
                  onReset={() => {
                    setStatus(undefined);
                    setAudience(undefined);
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
                  <FilterSelect
                    label="Audience"
                    value={audience}
                    options={AUDIENCE_OPTIONS}
                    onChange={setAudience}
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
        title={readOnly ? 'View announcement' : form?.id ? 'Edit announcement' : 'Create announcement'}
        description="Set audience, publish window, and draft or publish status."
        width="lg"
        footer={
          form && !readOnly ? (
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setForm(null)}>
                Cancel
              </Button>
              <Button type="button" disabled={save.isPending} onClick={() => save.mutate(form)}>
                Save
              </Button>
            </div>
          ) : (
            <div className="flex justify-end">
              <Button type="button" variant="outline" onClick={() => setForm(null)}>
                Close
              </Button>
            </div>
          )
        }
      >
        {form ? (
          <div className="grid gap-3">
            <div className="space-y-1.5">
              <Label>Title *</Label>
              <Input
                value={form.title}
                disabled={readOnly}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Message body *</Label>
              <Textarea
                rows={6}
                value={form.body}
                disabled={readOnly}
                onChange={(e) => setForm({ ...form, body: e.target.value })}
                className="font-sans text-sm leading-relaxed"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Status</Label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={form.status}
                  disabled={readOnly}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Audience</Label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={form.audienceType}
                  disabled={readOnly}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      audienceType: e.target.value,
                      targetDepartmentId: '',
                      targetBranchId: '',
                    })
                  }
                >
                  {AUDIENCE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {form.audienceType === 'Department' ? (
              <div className="space-y-1.5">
                <Label>Department</Label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={form.targetDepartmentId ?? ''}
                  disabled={readOnly}
                  onChange={(e) => setForm({ ...form, targetDepartmentId: e.target.value })}
                >
                  <option value="">Select department</option>
                  {departments.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
            {form.audienceType === 'Branch' ? (
              <div className="space-y-1.5">
                <Label>Location / Branch</Label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={form.targetBranchId ?? ''}
                  disabled={readOnly}
                  onChange={(e) => setForm({ ...form, targetBranchId: e.target.value })}
                >
                  <option value="">Select location</option>
                  {branches.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Publish date</Label>
                <Input
                  type="datetime-local"
                  value={form.publishFrom ?? ''}
                  disabled={readOnly}
                  onChange={(e) => setForm({ ...form, publishFrom: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Expiry date</Label>
                <Input
                  type="datetime-local"
                  value={form.publishTo ?? ''}
                  disabled={readOnly}
                  onChange={(e) => setForm({ ...form, publishTo: e.target.value })}
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={form.isPinned}
                disabled={readOnly}
                onCheckedChange={(checked) => setForm({ ...form, isPinned: checked === true })}
              />
              Pin to top
            </label>
          </div>
        ) : null}
      </CompactFormSheet>
    </LifecycleOpsShell>
  );
}
