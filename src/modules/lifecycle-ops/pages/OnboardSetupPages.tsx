import { createColumnHelper } from '@tanstack/react-table';
import { FileText, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';

import { CompactFormSheet, CompactSummaryCard } from '@/components/common/CompactFormSheet';
import { DeleteIconButton, TableRowIconActions } from '@/components/common/EditDeleteIconButtons';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  candidateOnboardingApi,
  candidateOnboardingKeys,
  companyLabel,
  type CandPolicy,
} from '@/services/hrms/candidateOnboardings';
import { notify } from '@/services/notification/toast.service';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { LifecycleOpsShell } from '../components/LifecycleOpsShell';

const POLICY_CATEGORIES = ['Terms & Conditions', 'HR Policy', 'IT Policy', 'Safety'];
const policyColumn = createColumnHelper<CandPolicy>();

export function TermsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CandPolicy | null>(null);
  const [pending, setPending] = useState<CandPolicy | null>(null);
  const [companyId, setCompanyId] = useState('');
  const [category, setCategory] = useState('Terms & Conditions');
  const [mandatory, setMandatory] = useState(true);
  const [active, setActive] = useState(true);
  const [title, setTitle] = useState('');
  const [order, setOrder] = useState(1);
  const [content, setContent] = useState('');
  const [bump, setBump] = useState(true);
  const [sections, setSections] = useState([{ title: '', contentHtml: '' }]);

  const lookups = useQuery({
    queryKey: candidateOnboardingKeys.lookups,
    queryFn: candidateOnboardingApi.lookups,
  });
  const list = useQuery({
    queryKey: candidateOnboardingKeys.policies,
    queryFn: candidateOnboardingApi.policies,
  });

  function resetPack() {
    setEditing(null);
    setCompanyId('');
    setCategory('Terms & Conditions');
    setMandatory(true);
    setActive(true);
    setSections([{ title: '', contentHtml: '' }]);
    setOpen(true);
  }

  async function openEdit(row: CandPolicy) {
    const detail = await candidateOnboardingApi.policy(row.id);
    setEditing(detail);
    setCompanyId(detail.organizationCompanyGuid ?? '');
    setCategory(detail.category ?? 'Terms & Conditions');
    setMandatory(detail.isMandatory);
    setActive(detail.isActive);
    setTitle(detail.title);
    setOrder(detail.displayOrder);
    setContent(detail.contentHtml);
    setBump(true);
    setOpen(true);
  }

  const save = useMutation({
    mutationFn: async () => {
      if (!companyId) throw new Error('Company is required');
      if (editing) {
        if (!title.trim() || !content.trim()) throw new Error('Title and content are required.');
        return candidateOnboardingApi.updatePolicy(editing.id, {
          organizationCompanyGuid: companyId,
          title,
          category,
          contentHtml: content,
          displayOrder: order,
          isMandatory: mandatory,
          isActive: active,
          incrementVersion: bump,
        });
      }
      const filled = sections.filter((item) => item.title.trim() || item.contentHtml.trim());
      if (!filled.length) throw new Error('Add at least one policy section.');
      if (filled.some((item) => !item.title.trim() || !item.contentHtml.trim())) {
        throw new Error('Each section needs a title and content.');
      }
      return candidateOnboardingApi.createPolicyBatch({
        organizationCompanyGuid: companyId,
        category,
        isMandatory: mandatory,
        isActive: active,
        startingDisplayOrder: 1,
        sections: filled,
      });
    },
    onSuccess: async () => {
      notify.success(editing ? 'Policy saved' : 'Policy pack saved');
      setOpen(false);
      await queryClient.invalidateQueries({ queryKey: candidateOnboardingKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not save policy'),
  });

  const remove = useMutation({
    mutationFn: () => candidateOnboardingApi.deletePolicy(pending!.id),
    onSuccess: async () => {
      notify.success('Policy deleted');
      setPending(null);
      await queryClient.invalidateQueries({ queryKey: candidateOnboardingKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not delete policy'),
  });

  const rows = list.data ?? [];
  const companies = lookups.data?.companies ?? [];
  const needle = search.trim().toLowerCase();
  const visible = useMemo(
    () =>
      rows.filter((row) => {
        if (!needle) return true;
        return [
          row.title,
          row.category,
          companyLabel({
            name: row.organizationCompanyName,
            code: row.organizationCompanyCode,
          }),
        ]
          .join(' ')
          .toLowerCase()
          .includes(needle);
      }),
    [rows, needle],
  );

  const columns = useMemo(
    () => [
      policyColumn.accessor('title', {
        header: 'Title',
        meta: { label: 'Title' },
        enableHiding: false,
        cell: ({ getValue }) => <span className="font-medium">{getValue()}</span>,
      }),
      policyColumn.accessor(
        (row) =>
          companyLabel({
            name: row.organizationCompanyName,
            code: row.organizationCompanyCode,
          }),
        {
          id: 'company',
          header: 'Company',
          meta: { label: 'Company' },
        },
      ),
      policyColumn.accessor((row) => row.category || '—', {
        id: 'category',
        header: 'Category',
        meta: { label: 'Category' },
      }),
      policyColumn.accessor('policyVersion', {
        header: 'Version',
        meta: { label: 'Version', cellClassName: 'tabular-nums' },
      }),
      policyColumn.accessor('displayOrder', {
        header: 'Order',
        meta: { label: 'Order', cellClassName: 'tabular-nums' },
      }),
      policyColumn.accessor('isMandatory', {
        header: 'Mandatory',
        meta: { label: 'Mandatory' },
        cell: ({ getValue }) => (getValue() ? 'Yes' : 'No'),
      }),
      policyColumn.accessor('isActive', {
        header: 'Active',
        meta: { label: 'Active' },
        cell: ({ getValue }) => (
          <StatusBadge
            label={getValue() ? 'Active' : 'Inactive'}
            tone={getValue() ? 'success' : 'neutral'}
          />
        ),
      }),
      policyColumn.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { label: 'Actions', headerClassName: 'text-right', cellClassName: 'text-right' },
        enableSorting: false,
        cell: ({ row: { original } }) => {
          const openRow = () => void openEdit(original);
          return (
            <TableRowIconActions
              onView={openRow}
              onEdit={openRow}
              onDelete={() => setPending(original)}
            />
          );
        },
      }),
    ],
    [],
  );

  return (
    <LifecycleOpsShell
      title="Terms & Conditions"
      description="Manage company policy packs, versions and mandatory acknowledgements."
      actions={
        <Button type="button" onClick={resetPack}>
          <Plus />
          Add Policy Pack
        </Button>
      }
    >
      {list.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(list.error)}
        </p>
      ) : (
        <DataTable
          columns={columns}
          data={visible}
          isLoading={list.isLoading}
          getRowId={(row) => row.id}
          empty={<EmptyState title="No policies" description="Add a policy pack for invitations." />}
          toolbar={(table) => (
            <DataTableToolbar
              table={table}
              search={
                <SearchInput
                  onSearch={setSearch}
                  placeholder="Search name, code or email"
                />
              }
            />
          )}
        />
      )}

      <CompactFormSheet
        open={open}
        onOpenChange={setOpen}
        title={editing ? 'Edit Policy' : 'Add Policy Pack'}
        width="2xl"
        summary={
          <CompactSummaryCard
            icon={<FileText className="size-5" />}
            title={editing ? title || 'Policy pack' : 'New policy pack'}
            subtitle={category || 'Onboarding policy'}
          />
        }
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="button" disabled={save.isPending} onClick={() => save.mutate()}>
              {save.isPending ? 'Saving…' : 'Save Changes'}
            </Button>
          </>
        }
      >
          <div className="space-y-5">
            <section className="space-y-3">
              <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Policy settings
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>
                    Company <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={companyId || '__none'}
                    onValueChange={(value) => setCompanyId(value === '__none' ? '' : value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select company" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none">Select company</SelectItem>
                      {companies.map((company) => (
                        <SelectItem key={company.id} value={company.id}>
                          {companyLabel(company)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Category</Label>
                  <Input
                    list="pol-cats"
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                    placeholder="e.g. Terms & Conditions"
                  />
                  <datalist id="pol-cats">
                    {POLICY_CATEGORIES.map((item) => (
                      <option key={item} value={item} />
                    ))}
                  </datalist>
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox checked={mandatory} onCheckedChange={(value) => setMandatory(value === true)} />
                  Mandatory
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox checked={active} onCheckedChange={(value) => setActive(value === true)} />
                  Active
                </label>
              </div>
            </section>

            {editing ? (
              <section className="space-y-3">
                <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Policy content
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label>Title</Label>
                    <Input maxLength={200} value={title} onChange={(event) => setTitle(event.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Display order</Label>
                    <Input
                      type="number"
                      min={1}
                      value={order}
                      onChange={(event) => setOrder(Number(event.target.value))}
                    />
                  </div>
                  <div className="space-y-1.5 sm:col-span-3">
                    <Label>Content (HTML allowed)</Label>
                    <Textarea rows={10} value={content} onChange={(event) => setContent(event.target.value)} />
                  </div>
                  <label className="flex items-center gap-2 text-sm sm:col-span-3">
                    <Checkbox checked={bump} onCheckedChange={(value) => setBump(value === true)} />
                    Increment version (candidates must re-acknowledge)
                  </label>
                </div>
              </section>
            ) : (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Policy sections
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setSections((current) => [...current, { title: '', contentHtml: '' }])}
                  >
                    <Plus className="size-4" />
                    Add section
                  </Button>
                </div>
                {sections.map((section, index) => (
                  <div key={index} className="space-y-2 rounded-lg border p-3">
                    <div className="flex items-center justify-between">
                      <Label>Section title</Label>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setSections((current) =>
                            current.length === 1
                              ? [{ title: '', contentHtml: '' }]
                              : current.filter((_, itemIndex) => itemIndex !== index),
                          )
                        }
                      >
                        Remove
                      </Button>
                    </div>
                    <Input
                      maxLength={200}
                      value={section.title}
                      onChange={(event) =>
                        setSections((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index ? { ...item, title: event.target.value } : item,
                          ),
                        )
                      }
                    />
                    <Label>Content (HTML allowed)</Label>
                    <Textarea
                      rows={5}
                      value={section.contentHtml}
                      onChange={(event) =>
                        setSections((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index ? { ...item, contentHtml: event.target.value } : item,
                          ),
                        )
                      }
                    />
                  </div>
                ))}
              </section>
            )}
          </div>
      </CompactFormSheet>

      <Dialog open={Boolean(pending)} onOpenChange={(next) => !next && setPending(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete policy?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            This policy pack will be removed from onboarding setup.
          </p>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setPending(null)}>
              Cancel
            </Button>
            <DeleteIconButton disabled={remove.isPending} onClick={() => remove.mutate()} />
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </LifecycleOpsShell>
  );
}

export function AddPolicyPackPage() {
  const navigate = useNavigate();
  return (
    <LifecycleOpsShell
      title="Add Policy Pack"
      description="Policy packs are created from Terms & Conditions with company, category, sections and acknowledgements."
      actions={
        <Button type="button" variant="outline" onClick={() => navigate('/ops/onboard/terms')}>
          Back to terms
        </Button>
      }
    >
      <p className="text-sm text-muted-foreground">
        Open Terms & Conditions and use Add Policy Pack. The dialog uses the same fields and
        `/api/v1/candidate-onboardings/policies/batch` workflow as HRMS_OLD.
      </p>
      <Button type="button" onClick={() => navigate('/ops/onboard/terms')}>
        Open Terms & Conditions
      </Button>
    </LifecycleOpsShell>
  );
}
