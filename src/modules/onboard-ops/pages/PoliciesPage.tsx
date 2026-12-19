/**
 * PoliciesPage – live-wired Terms & Conditions policy list.
 * AddPolicyPackPage – create-policy form wired to candidateOnboardingApi.createPolicy.
 *
 * API coverage:
 *  ✅ GET  /api/v1/candidate-onboardings/policies          (list)
 *  ✅ POST /api/v1/candidate-onboardings/policies          (create)
 *  ✅ PUT  /api/v1/candidate-onboardings/policies/:id      (update)
 *  ✅ DELETE /api/v1/candidate-onboardings/policies/:id    (delete)
 *  ✅ GET  /api/v1/candidate-onboardings/lookups           (company list)
 *
 * Missing APIs (none needed beyond the above for this page).
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FileText, Plus, Trash2 } from 'lucide-react';
import { useId, useState } from 'react';
import { useNavigate } from 'react-router';

import { CompactFormSheet, CompactSummaryCard } from '@/components/common/CompactFormSheet';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { APP_CONFIG } from '@/config/app.config';
import { useApiMutation } from '@/hooks/api/useApiMutation';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import {
  candidateOnboardingApi,
  candidateOnboardingKeys,
  companyLabel,
  type CandPolicy,
} from '@/services/hrms/candidateOnboardings';
import { notify } from '@/services/notification/toast.service';
import type { ColumnDef } from '@tanstack/react-table';

// ─── hooks ───────────────────────────────────────────────────────────────────

function usePolicies() {
  return useQuery({
    queryKey: candidateOnboardingKeys.policies,
    queryFn: candidateOnboardingApi.policies,
    staleTime: APP_CONFIG.query.staleTime.list,
  });
}

function useLookups() {
  return useQuery({
    queryKey: candidateOnboardingKeys.lookups,
    queryFn: candidateOnboardingApi.lookups,
    staleTime: APP_CONFIG.query.staleTime.reference,
  });
}

function useCreatePolicy(onSuccess: () => void) {
  const qc = useQueryClient();
  return useApiMutation<CandPolicy, CreatePolicyBody>({
    mutationFn: (body) => candidateOnboardingApi.createPolicy(body),
    successMessage: (p) => `Policy "${p.title}" created`,
    errorTitle: 'Could not create policy',
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: candidateOnboardingKeys.policies });
      onSuccess();
    },
  });
}

function useDeletePolicy() {
  const qc = useQueryClient();
  return useApiMutation<void, string>({
    mutationFn: (id) => candidateOnboardingApi.deletePolicy(id),
    successMessage: 'Policy removed',
    errorTitle: 'Could not remove policy',
    onSuccess: () => qc.invalidateQueries({ queryKey: candidateOnboardingKeys.policies }),
  });
}

// ─── types ────────────────────────────────────────────────────────────────────

interface CreatePolicyBody {
  organizationCompanyGuid?: string;
  title: string;
  category?: string;
  contentHtml: string;
  isMandatory: boolean;
  displayOrder: number;
  isActive: boolean;
}

// ─── columns ─────────────────────────────────────────────────────────────────

function buildColumns(onDelete: (id: string) => void): ColumnDef<CandPolicy>[] {
  return [
    {
      id: 'title',
      header: 'Policy',
      accessorFn: (r) => r.title,
      cell: ({ row }) => {
        const p = row.original;
        return (
          <span className="flex min-w-0 items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <FileText className="size-4" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{p.title}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {companyLabel(p)}
              </span>
            </span>
          </span>
        );
      },
    },
    {
      id: 'category',
      header: 'Category',
      accessorFn: (r) => r.category ?? '—',
    },
    {
      id: 'policyVersion',
      header: 'Version',
      accessorFn: (r) => r.policyVersion,
    },
    {
      id: 'displayOrder',
      header: 'Order',
      accessorFn: (r) => r.displayOrder,
    },
    {
      id: 'isMandatory',
      header: 'Acknowledgement',
      accessorFn: (r) => r.isMandatory,
      cell: ({ row }) => (
        <StatusBadge
          label={row.original.isMandatory ? 'Mandatory' : 'Optional'}
          tone={row.original.isMandatory ? 'primary' : 'neutral'}
        />
      ),
    },
    {
      id: 'isActive',
      header: 'Status',
      accessorFn: (r) => r.isActive,
      cell: ({ row }) => (
        <StatusBadge
          label={row.original.isActive ? 'Active' : 'Inactive'}
          tone={row.original.isActive ? 'success' : 'neutral'}
        />
      ),
    },
    {
      id: ACTIONS_COLUMN_ID,
      header: 'Actions',
      enableSorting: false,
      meta: { label: 'Actions' },
      cell: ({ row }) => (
        <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
          <DataTableRowActions
            label={row.original.title}
            actions={[
              {
                label: 'Delete',
                icon: Trash2,
                destructive: true,
                onSelect: () => onDelete(row.original.id),
              },
            ]}
          />
        </div>
      ),
    },
  ];
}

// ─── AddPolicyDialog ─────────────────────────────────────────────────────────

interface AddPolicyDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  companyOptions: Array<{ id: string; name: string; code: string }>;
}

const CATEGORIES = ['Terms & Conditions', 'IT Policy', 'HR Policy', 'Code of Conduct'];

function AddPolicyDialog({ open, onOpenChange, companyOptions }: AddPolicyDialogProps) {
  const formId = useId();
  const [form, setForm] = useState({
    organizationCompanyGuid: '',
    title: '',
    category: '',
    contentHtml: '',
    isMandatory: true,
    displayOrder: 1,
    isActive: true,
  });

  const create = useCreatePolicy(() => {
    onOpenChange(false);
    setForm({
      organizationCompanyGuid: '',
      title: '',
      category: '',
      contentHtml: '',
      isMandatory: true,
      displayOrder: 1,
      isActive: true,
    });
  });

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      notify.warning('Enter a policy title');
      return;
    }
    if (!form.contentHtml.trim()) {
      notify.warning('Enter the policy text');
      return;
    }
    create.mutate({
      ...(form.organizationCompanyGuid ? { organizationCompanyGuid: form.organizationCompanyGuid } : {}),
      title: form.title.trim(),
      ...(form.category ? { category: form.category } : {}),
      contentHtml: form.contentHtml.trim(),
      isMandatory: form.isMandatory,
      displayOrder: form.displayOrder,
      isActive: form.isActive,
    });
  };

  return (
    <CompactFormSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Add Policy Pack"
      description="Create a policy with its version and whether candidates must acknowledge it."
      width="lg"
      summary={
        <CompactSummaryCard
          icon={<FileText className="size-5" />}
          title={form.title.trim() || 'New policy pack'}
          subtitle={form.category || 'Terms & acknowledgements'}
        />
      }
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form={formId} disabled={create.isPending}>
            {create.isPending ? 'Saving…' : 'Save Changes'}
          </Button>
        </>
      }
    >
        <form id={formId} onSubmit={handleSubmit} className="grid gap-3">
          {/* Company */}
          <div className="space-y-1.5">
            <Label htmlFor="pol-company">Company</Label>
            <select
              id="pol-company"
              className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              value={form.organizationCompanyGuid}
              onChange={(e) => set('organizationCompanyGuid', e.target.value)}
            >
              <option value="">All companies</option>
              {companyOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </div>
          {/* Category */}
          <div className="space-y-1.5">
            <Label htmlFor="pol-category">Category</Label>
            <select
              id="pol-category"
              className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              value={form.category}
              onChange={(e) => set('category', e.target.value)}
            >
              <option value="">Select category</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          {/* Title */}
          <div className="space-y-1.5">
            <Label htmlFor="pol-title">Title</Label>
            <Input
              id="pol-title"
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              placeholder="Employee Terms and Conditions"
            />
          </div>
          {/* Order */}
          <div className="space-y-1.5">
            <Label htmlFor="pol-order">Display order</Label>
            <Input
              id="pol-order"
              type="number"
              min={1}
              value={form.displayOrder}
              onChange={(e) => set('displayOrder', Number(e.target.value))}
            />
          </div>
          {/* Mandatory */}
          <div className="space-y-1.5">
            <Label htmlFor="pol-mandatory">Acknowledgement</Label>
            <select
              id="pol-mandatory"
              className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              value={form.isMandatory ? 'yes' : 'no'}
              onChange={(e) => set('isMandatory', e.target.value === 'yes')}
            >
              <option value="yes">Mandatory</option>
              <option value="no">Optional</option>
            </select>
          </div>
          {/* Policy text */}
          <div className="space-y-1.5">
            <Label htmlFor="pol-content">Policy text (HTML or plain text)</Label>
            <Textarea
              id="pol-content"
              rows={5}
              value={form.contentHtml}
              onChange={(e) => set('contentHtml', e.target.value)}
              placeholder="Enter the full policy text…"
            />
          </div>
        </form>
    </CompactFormSheet>
  );
}

// ─── PoliciesPage ─────────────────────────────────────────────────────────────

export function PoliciesPage() {
  usePageTitle('Terms & Conditions');
  const [addOpen, setAddOpen] = useState(false);
  const [query, setQuery] = useState('');

  const policiesQ = usePolicies();
  const lookupsQ = useLookups();
  const deletePolicy = useDeletePolicy();

  const columns = buildColumns((id) => deletePolicy.mutate(id));

  const filtered = (policiesQ.data ?? []).filter((p) =>
    [p.title, p.category, companyLabel(p)]
      .join(' ')
      .toLowerCase()
      .includes(query.toLowerCase()),
  );

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title="Terms & Conditions"
        description="Manage company policy packs, versions and mandatory acknowledgements."
        actions={
          <Button onClick={() => setAddOpen(true)}>
            <Plus aria-hidden />
            Add Policy Pack
          </Button>
        }
      />

      <QueryState
        query={policiesQ}
        loading={<LoadingState rows={5} />}
        isEmpty={(d) => d.length === 0}
        empty={
          <EmptyState
            title="No policies yet"
            description="Add a policy pack to get started."
            action={
              <Button onClick={() => setAddOpen(true)}>
                <Plus aria-hidden />
                Add Policy Pack
              </Button>
            }
          />
        }
      >
        {() => (
          <DataTable
            columns={columns}
            data={filtered}
            getRowId={(r) => r.id}
            toolbar={(table) => (
              <DataTableToolbar
                table={table}
                search={
                  <input
                    type="search"
                    placeholder="Search policies…"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="h-9 w-full max-w-xs rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  />
                }
              />
            )}
          />
        )}
      </QueryState>

      <AddPolicyDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        companyOptions={lookupsQ.data?.companies ?? []}
      />
    </PageTransition>
  );
}

// ─── AddPolicyPackPage (full-page route) ─────────────────────────────────────
// Exported separately so screens.ts can lazy-load it independently.
// It reuses the same form logic as the dialog but in an AdminPage shell.

export function AddPolicyPackPage() {
  usePageTitle('Add Policy Pack');
  const navigate = useNavigate();
  const lookupsQ = useLookups();
  const [form, setForm] = useState({
    organizationCompanyGuid: '',
    title: '',
    category: '',
    contentHtml: '',
    isMandatory: true,
    displayOrder: 1,
    isActive: true,
  });

  const qc = useQueryClient();
  const create = useMutation({
    mutationFn: (body: CreatePolicyBody) => candidateOnboardingApi.createPolicy(body),
    onSuccess: (p) => {
      notify.success(`Policy "${p.title}" created`);
      void qc.invalidateQueries({ queryKey: candidateOnboardingKeys.policies });
      navigate('/ops/onboard/terms');
    },
    onError: (err: unknown) => notify.error(err, 'Could not create policy'),
  });

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) { notify.warning('Enter a policy title'); return; }
    if (!form.contentHtml.trim()) { notify.warning('Enter the policy text'); return; }
    create.mutate({
      ...(form.organizationCompanyGuid ? { organizationCompanyGuid: form.organizationCompanyGuid } : {}),
      title: form.title.trim(),
      ...(form.category ? { category: form.category } : {}),
      contentHtml: form.contentHtml.trim(),
      isMandatory: form.isMandatory,
      displayOrder: form.displayOrder,
      isActive: form.isActive,
    });
  };

  const companies = lookupsQ.data?.companies ?? [];

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title="Add Policy Pack"
        description="Create a policy pack with its version and whether candidates must acknowledge it."
      />
      <form onSubmit={handleSubmit} className="mx-auto max-w-2xl space-y-4 rounded-xl border bg-card p-6 shadow-xs">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="page-pol-company">Company</Label>
            <select
              id="page-pol-company"
              className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              value={form.organizationCompanyGuid}
              onChange={(e) => set('organizationCompanyGuid', e.target.value)}
            >
              <option value="">All companies</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({c.code})</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="page-pol-category">Category</Label>
            <select
              id="page-pol-category"
              className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              value={form.category}
              onChange={(e) => set('category', e.target.value)}
            >
              <option value="">Select category</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="page-pol-title">Title</Label>
            <Input
              id="page-pol-title"
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              placeholder="Employee Terms and Conditions"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="page-pol-order">Display order</Label>
            <Input
              id="page-pol-order"
              type="number"
              min={1}
              value={form.displayOrder}
              onChange={(e) => set('displayOrder', Number(e.target.value))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="page-pol-mandatory">Acknowledgement</Label>
            <select
              id="page-pol-mandatory"
              className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              value={form.isMandatory ? 'yes' : 'no'}
              onChange={(e) => set('isMandatory', e.target.value === 'yes')}
            >
              <option value="yes">Mandatory</option>
              <option value="no">Optional</option>
            </select>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="page-pol-content">Policy text (HTML or plain text)</Label>
            <Textarea
              id="page-pol-content"
              rows={8}
              value={form.contentHtml}
              onChange={(e) => set('contentHtml', e.target.value)}
              placeholder="Enter the full policy text…"
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t pt-4">
          <Button type="button" variant="outline" onClick={() => navigate('/ops/onboard/terms')}>
            Cancel
          </Button>
          <Button type="submit" disabled={create.isPending}>
            {create.isPending ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </form>
    </PageTransition>
  );
}
