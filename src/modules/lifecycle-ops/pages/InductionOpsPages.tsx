import { Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';

import { TableRowIconActions } from '@/components/common/EditDeleteIconButtons';

import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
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
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  peopleInductionApi,
  peopleInductionKeys,
  type InductionTemplateDetail,
  type InductionTemplateTask,
  type SaveInductionTemplate,
} from '@/services/hrms/peopleInduction';
import { notify } from '@/services/notification/toast.service';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { LifecycleOpsShell } from '../components/LifecycleOpsShell';
import { dayLabel, lifecycleTone } from '../utils/status';

const onboardingStages: Array<[string, string]> = [
  ['PreJoining', 'Pre-Joining'],
  ['FirstDay', 'First Day'],
  ['FirstWeek', 'First Week'],
  ['FirstMonth', 'First Month'],
  ['ThreeMonth', '3 Month'],
  ['OneYear', 'One Year'],
];
const offboardingStages: Array<[string, string]> = [
  ['Resignation', 'Resignation'],
  ['NoticePeriod', 'Notice Period'],
  ['ItAccessClearance', 'IT Access'],
  ['AssetClearance', 'Asset Clearance'],
  ['HrClearance', 'HR Clearance'],
  ['FinanceSettlement', 'Finance / F&F'],
  ['ExitDocuments', 'Exit Documents'],
  ['FinalExit', 'Final Exit'],
];

function blankTask(eventType: string): Omit<InductionTemplateTask, 'id'> {
  return {
    itemCode: '',
    taskName: '',
    description: '',
    stage: eventType === 'Offboarding' ? 'Resignation' : 'FirstDay',
    taskType: 'Activity',
    category: 'HR',
    assignedRole: 'HR',
    dueOffsetDays: 0,
    sortOrder: 10,
    isMandatory: true,
    requiresEvidence: false,
    requiresVerification: false,
    linkedModule: '',
  };
}

export function InductionTemplateEditor({ initialEventType = '' }: { initialEventType?: string }) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState({ searchTerm: '', eventType: initialEventType });
  const [applied, setApplied] = useState({ searchTerm: '', eventType: initialEventType });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<InductionTemplateDetail | null>(null);
  const [form, setForm] = useState({
    templateName: '',
    eventType: 'NewJoiner',
    description: '',
    departmentId: '',
    designationId: '',
    employmentType: '',
    isDefault: false,
    isActive: true,
  });
  const [items, setItems] = useState<Array<Omit<InductionTemplateTask, 'id'> & { id?: string }>>([]);
  const lookups = useQuery({ queryKey: peopleInductionKeys.lookups, queryFn: peopleInductionApi.lookups });
  const list = useQuery({
    queryKey: peopleInductionKeys.templates(applied),
    queryFn: () => peopleInductionApi.templates(applied),
  });
  const stages = form.eventType === 'Offboarding' ? offboardingStages : onboardingStages;

  async function openEdit(id: string) {
    const detail = await peopleInductionApi.template(id);
    setEditing(detail);
    setForm({
      templateName: detail.templateName,
      eventType: detail.eventType,
      description: detail.description ?? '',
      departmentId: detail.departmentId ?? '',
      designationId: detail.designationId ?? '',
      employmentType: detail.employmentType ?? '',
      isDefault: detail.isDefault,
      isActive: detail.isActive,
    });
    setItems(detail.items.map((item) => ({ ...item })));
    setOpen(true);
  }

  const save = useMutation({
    mutationFn: () => {
      if (!form.templateName.trim()) throw new Error('Name is required.');
      if (items.length === 0) throw new Error('Add at least one induction task.');
      const body: SaveInductionTemplate = {
        ...form,
        departmentId: form.departmentId || null,
        designationId: form.designationId || null,
        employmentType: form.employmentType || null,
        items: items.map((item, index) => ({ ...item, sortOrder: (index + 1) * 10 })),
      };
      return editing
        ? peopleInductionApi.updateTemplate(editing.id, body)
        : peopleInductionApi.createTemplate(body);
    },
    onSuccess: async () => {
      notify.success('Template saved');
      setOpen(false);
      await queryClient.invalidateQueries({ queryKey: peopleInductionKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not save template'),
  });

  const remove = useMutation({
    mutationFn: (id: string) => peopleInductionApi.deleteTemplate(id),
    onSuccess: async () => {
      notify.success('Template deleted');
      setOpen(false);
      await queryClient.invalidateQueries({ queryKey: peopleInductionKeys.all });
    },
    onError: (error) => notify.error(error, 'Delete failed'),
  });

  return (
    <>
      <div className="flex flex-wrap items-end gap-2 rounded-lg border p-3">
        <div className="space-y-1">
          <Label>Search</Label>
          <Input
            className="w-48"
            value={draft.searchTerm}
            onChange={(e) => setDraft((c) => ({ ...c, searchTerm: e.target.value }))}
          />
        </div>
        <div className="space-y-1">
          <Label>Program</Label>
          <Select
            value={draft.eventType || '__all'}
            onValueChange={(value) => setDraft((c) => ({ ...c, eventType: value === '__all' ? '' : value }))}
          >
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all">All</SelectItem>
              <SelectItem value="NewJoiner">Onboarding</SelectItem>
              <SelectItem value="Offboarding">Offboarding</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button type="button" onClick={() => setApplied(draft)}>
          Apply
        </Button>
        <Button
          type="button"
          onClick={() => {
            setEditing(null);
            setForm({
              templateName: '',
              eventType: 'NewJoiner',
              description: '',
              departmentId: '',
              designationId: '',
              employmentType: '',
              isDefault: false,
              isActive: true,
            });
            setItems([]);
            setOpen(true);
          }}
        >
          <Plus />
          New template
        </Button>
      </div>
      {list.isLoading ? <LoadingState variant="rows" /> : null}
      {list.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(list.error)}
        </p>
      ) : null}
      {(list.data?.items.length ?? 0) === 0 && !list.isLoading ? (
        <EmptyState title="No templates" description="Create onboarding or offboarding catalogues." />
      ) : (
        <ul className="divide-y rounded-lg border">
          {(list.data?.items ?? []).map((row) => (
            <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div>
                <p className="font-medium">{row.templateName}</p>
                <p className="text-sm text-muted-foreground">
                  {row.templateCode} · {row.programLabel} · {row.itemCount} items · {row.mandatoryItemCount}{' '}
                  mandatory
                </p>
              </div>
              <div className="flex gap-2">
                <StatusBadge
                  label={row.isActive ? 'Active' : 'Inactive'}
                  tone={row.isActive ? 'success' : 'neutral'}
                />
                <TableRowIconActions
                  onView={() => void openEdit(row.id)}
                  onEdit={() => void openEdit(row.id)}
                  onDelete={() => remove.mutate(row.id)}
                />
              </div>
            </li>
          ))}
        </ul>
      )}

      <CompactFormSheet
        open={open}
        onOpenChange={setOpen}
        title={editing ? 'Edit template' : 'New template'}
        width="2xl"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Close
            </Button>
            <Button type="button" disabled={save.isPending} onClick={() => save.mutate()}>
              {save.isPending ? 'Saving…' : 'Save Changes'}
            </Button>
          </>
        }
      >
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Name</Label>
              <Input
                value={form.templateName}
                onChange={(e) => setForm((c) => ({ ...c, templateName: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Program</Label>
              <Select
                value={form.eventType}
                onValueChange={(eventType) => setForm((c) => ({ ...c, eventType }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NewJoiner">Onboarding</SelectItem>
                  <SelectItem value="Offboarding">Offboarding</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Employment type</Label>
              <Input
                value={form.employmentType}
                onChange={(e) => setForm((c) => ({ ...c, employmentType: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Description</Label>
              <Textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm((c) => ({ ...c, description: e.target.value }))}
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={form.isDefault} onCheckedChange={(v) => setForm((c) => ({ ...c, isDefault: Boolean(v) }))} />
              Default
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={form.isActive} onCheckedChange={(isActive) => setForm((c) => ({ ...c, isActive }))} />
              Active
            </label>
          </div>
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">Tasks ({items.length})</p>
            <Button type="button" size="sm" variant="outline" onClick={() => setItems((c) => [...c, blankTask(form.eventType)])}>
              <Plus className="size-4" />
              Add task
            </Button>
          </div>
          {items.map((item, index) => (
            <div key={item.id ?? index} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-6">
              <div className="sm:col-span-3">
                <Label>Task</Label>
                <Input
                  value={item.taskName}
                  onChange={(e) =>
                    setItems((c) => c.map((row, i) => (i === index ? { ...row, taskName: e.target.value } : row)))
                  }
                />
              </div>
              <div>
                <Label>Stage</Label>
                <Select
                  value={item.stage}
                  onValueChange={(stage) =>
                    setItems((c) => c.map((row, i) => (i === index ? { ...row, stage } : row)))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {stages.map(([id, name]) => (
                      <SelectItem key={id} value={id}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Due offset (days)</Label>
                <Input
                  type="number"
                  value={item.dueOffsetDays}
                  onChange={(e) =>
                    setItems((c) =>
                      c.map((row, i) => (i === index ? { ...row, dueOffsetDays: Number(e.target.value) } : row)),
                    )
                  }
                />
              </div>
              <div className="flex items-end">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setItems((c) => c.filter((_, i) => i !== index))}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
              <label className="flex items-center gap-2 text-sm sm:col-span-2">
                <Checkbox
                  checked={item.isMandatory}
                  onCheckedChange={(v) =>
                    setItems((c) => c.map((row, i) => (i === index ? { ...row, isMandatory: Boolean(v) } : row)))
                  }
                />
                Mandatory
              </label>
              <label className="flex items-center gap-2 text-sm sm:col-span-2">
                <Checkbox
                  checked={item.requiresEvidence}
                  onCheckedChange={(v) =>
                    setItems((c) =>
                      c.map((row, i) => (i === index ? { ...row, requiresEvidence: Boolean(v) } : row)),
                    )
                  }
                />
                Evidence
              </label>
              <label className="flex items-center gap-2 text-sm sm:col-span-2">
                <Checkbox
                  checked={item.requiresVerification}
                  onCheckedChange={(v) =>
                    setItems((c) =>
                      c.map((row, i) => (i === index ? { ...row, requiresVerification: Boolean(v) } : row)),
                    )
                  }
                />
                Verification
              </label>
            </div>
          ))}
          <p className="text-xs text-muted-foreground">
            Lookups: {lookups.data?.taskTypes?.join(', ') || '—'}
          </p>
      </CompactFormSheet>
    </>
  );
}

export function InductionWorkbench({
  checklistId,
  onClose,
}: {
  checklistId: string;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const detail = useQuery({
    queryKey: peopleInductionKeys.detail(checklistId),
    queryFn: () => peopleInductionApi.get(checklistId),
  });
  const lookups = useQuery({ queryKey: peopleInductionKeys.lookups, queryFn: peopleInductionApi.lookups });
  const [statusItem, setStatusItem] = useState<string | null>(null);
  const [status, setStatus] = useState('Completed');
  const [remarks, setRemarks] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [itemOpen, setItemOpen] = useState(false);
  const [itemForm, setItemForm] = useState({
    taskName: '',
    description: '',
    stage: 'FirstDay',
    taskType: 'Activity',
    category: 'HR',
    assignedRole: 'HR',
    assignedToUserId: '',
    dueDate: '',
    priority: 'Medium',
    isMandatory: true,
    requiresEvidence: false,
    requiresVerification: false,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: peopleInductionKeys.all });
  const row = detail.data;
  const grouped = useMemo(
    () => (row?.stages ?? []).map((stage) => ({ stage, items: (row?.items ?? []).filter((item) => item.stage === stage.key) })),
    [row],
  );

  const add = useMutation({
    mutationFn: () => peopleInductionApi.addItem(checklistId, itemForm),
    onSuccess: async () => {
      notify.success('Task saved');
      setItemOpen(false);
      await refresh();
    },
    onError: (error) => notify.error(error, 'Could not add task'),
  });
  const statusMut = useMutation({
    mutationFn: () => peopleInductionApi.updateItemStatus(statusItem!, status, remarks, file),
    onSuccess: async () => {
      notify.success('Status updated');
      setStatusItem(null);
      setRemarks('');
      setFile(null);
      await refresh();
    },
    onError: (error) => notify.error(error, 'Status failed'),
  });
  const verifyMut = useMutation({
    mutationFn: (itemId: string) => peopleInductionApi.verify(itemId, 'Verified'),
    onSuccess: async () => {
      notify.success('Verified');
      await refresh();
    },
    onError: (error) => notify.error(error, 'Verify failed'),
  });
  const generate = useMutation({
    mutationFn: () => peopleInductionApi.generate(checklistId),
    onSuccess: async () => {
      notify.success('Tasks generated');
      await refresh();
    },
    onError: (error) => notify.error(error, 'Generate failed'),
  });
  const complete = useMutation({
    mutationFn: () => peopleInductionApi.complete(checklistId),
    onSuccess: async () => {
      notify.success('Completed');
      await refresh();
    },
    onError: (error) => notify.error(error, 'Complete failed'),
  });
  const cancel = useMutation({
    mutationFn: () => peopleInductionApi.cancel(checklistId, remarks || 'Cancelled'),
    onSuccess: async () => {
      notify.success('Cancelled');
      await refresh();
    },
    onError: (error) => notify.error(error, 'Cancel failed'),
  });
  const reopen = useMutation({
    mutationFn: () => peopleInductionApi.reopen(checklistId),
    onSuccess: async () => {
      notify.success('Reopened');
      await refresh();
    },
    onError: (error) => notify.error(error, 'Reopen failed'),
  });

  return (
    <>
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>
            {row ? `${row.checklistNumber} · ${row.employeeName}` : 'Checklist'}
          </DialogTitle>
        </DialogHeader>
        {detail.isLoading ? <LoadingState variant="rows" /> : null}
        {detail.isError ? (
          <p className="text-sm text-destructive">{getErrorMessage(detail.error)}</p>
        ) : null}
        {row ? (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <StatusBadge label={row.status} tone={lifecycleTone(row.status)} />
              <span className="text-sm text-muted-foreground">
                {row.programLabel} · {row.progressPercent}% · Due {dayLabel(row.dueDate)}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {row.canAddTask ? (
                <Button type="button" size="sm" variant="outline" onClick={() => setItemOpen(true)}>
                  Add task
                </Button>
              ) : null}
              {row.canGenerate ? (
                <Button type="button" size="sm" variant="outline" onClick={() => generate.mutate()}>
                  Generate items
                </Button>
              ) : null}
              {row.canReopen ? (
                <Button type="button" size="sm" variant="outline" onClick={() => reopen.mutate()}>
                  Reopen
                </Button>
              ) : null}
              {row.canCancel ? (
                <Button type="button" size="sm" variant="outline" onClick={() => cancel.mutate()}>
                  Cancel
                </Button>
              ) : null}
              {row.canComplete ? (
                <Button type="button" size="sm" onClick={() => complete.mutate()}>
                  Complete
                </Button>
              ) : null}
            </div>
            {grouped.map(({ stage, items }) => (
              <section key={stage.key} className="rounded-lg border">
                <div className="flex justify-between border-b px-3 py-2 text-sm">
                  <span className="font-medium">{stage.label}</span>
                  <span className="text-muted-foreground">
                    {stage.resolved}/{stage.total} · {stage.percent}%
                  </span>
                </div>
                <ul className="divide-y">
                  {items.map((item) => (
                    <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                      <div>
                        <p className="font-medium">{item.taskName}</p>
                        <p className="text-muted-foreground">
                          {item.assignedRole} · due {dayLabel(item.dueDate)}
                          {item.isMandatory ? ' · Mandatory' : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge
                          label={item.displayStatus || item.status}
                          tone={lifecycleTone(item.status)}
                        />
                        {item.canComplete ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setStatusItem(item.id);
                              setStatus('Completed');
                            }}
                          >
                            Update status
                          </Button>
                        ) : null}
                        {item.canVerify ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={verifyMut.isPending}
                            onClick={() => verifyMut.mutate(item.id)}
                          >
                            Verify
                          </Button>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        ) : null}

      </DialogContent>
    </Dialog>

      <CompactFormSheet
        open={Boolean(statusItem)}
        onOpenChange={(open) => !open && setStatusItem(null)}
        title="Update item status"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setStatusItem(null)}>
              Cancel
            </Button>
            <Button type="button" disabled={statusMut.isPending} onClick={() => statusMut.mutate()}>
              Save Changes
            </Button>
          </>
        }
      >
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(lookups.data?.itemStatuses ?? ['NotStarted', 'InProgress', 'Completed', 'Waived']).map(
              (item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ),
            )}
          </SelectContent>
        </Select>
        <Textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={2} />
        <Input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </CompactFormSheet>

      <CompactFormSheet
        open={itemOpen}
        onOpenChange={setItemOpen}
        title="Add task"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setItemOpen(false)}>
              Cancel
            </Button>
            <Button type="button" disabled={add.isPending || !itemForm.taskName.trim()} onClick={() => add.mutate()}>
              Add
            </Button>
          </>
        }
      >
        <Input
          placeholder="Task name"
          value={itemForm.taskName}
          onChange={(e) => setItemForm((c) => ({ ...c, taskName: e.target.value }))}
        />
        <Textarea
          placeholder="Description"
          value={itemForm.description}
          onChange={(e) => setItemForm((c) => ({ ...c, description: e.target.value }))}
        />
      </CompactFormSheet>
    </>
  );
}

export function InductionWorkbenchRoute() {
  return (
    <LifecycleOpsShell title="Induction workbench">
      <p className="text-sm text-muted-foreground">Open a checklist from Induction in progress.</p>
    </LifecycleOpsShell>
  );
}
