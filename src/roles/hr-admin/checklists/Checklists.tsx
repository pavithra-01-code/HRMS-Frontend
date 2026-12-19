import type { ColumnDef } from '@tanstack/react-table';
import { useMemo, useState } from 'react';

import { TableRowIconActions } from '@/components/common/EditDeleteIconButtons';
import { FilterSelect } from '@/components/common/FilterSelect';
import { ProgressBar } from '@/components/common/ProgressBar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { notify } from '@/services/notification/toast.service';

import { AddonCell, AddonTable, AdminPage } from '../addons/kit';

interface Task {
  id: string;
  task: string;
  status: string;
  due: string;
  assignee: string;
  priority: string;
}

interface Policy {
  id: string;
  name: string;
  description: string;
  items: string;
  appliesTo: string;
  status: string;
}

const TASKS: Task[] = [];

const POLICIES: Policy[] = [];

const TASK_COLUMNS: ColumnDef<Task>[] = [
  { accessorKey: 'task', header: 'Task' },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ getValue }) => <AddonCell value={String(getValue())} />,
  },
  { accessorKey: 'due', header: 'Due' },
  { accessorKey: 'assignee', header: 'Assigned to' },
  { accessorKey: 'priority', header: 'Priority' },
];

const POLICY_COLUMNS: ColumnDef<Policy>[] = [
  { accessorKey: 'name', header: 'Policy' },
  { accessorKey: 'description', header: 'Description' },
  { accessorKey: 'items', header: 'Checklist items' },
  { accessorKey: 'appliesTo', header: 'Applies to' },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ getValue }) => <AddonCell value={String(getValue())} />,
  },
];

function ChecklistTasks() {
  const [rows, setRows] = useState(TASKS);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<string>();
  const [task, setTask] = useState('');
  const [due, setDue] = useState('');
  const [assignee, setAssignee] = useState('Priya Sharma');

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return rows.filter(
      (row) =>
        (!status || row.status === status) &&
        (!needle ||
          row.task.toLowerCase().includes(needle) ||
          row.assignee.toLowerCase().includes(needle)),
    );
  }, [rows, search, status]);
  const done = rows.filter((row) => row.status === 'Completed').length;
  const percent = rows.length === 0 ? 0 : Math.round((done / rows.length) * 100);

  return (
    <div className="space-y-5">
      <div className="max-w-md space-y-1">
        <p className="text-sm text-muted-foreground">
          {done} of {rows.length} complete
        </p>
        <ProgressBar value={percent} label="HR checklist progress" />
      </div>
      <form
        className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-[minmax(0,1fr)_10rem_12rem_auto] sm:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          if (!task.trim() || !due) {
            notify.warning('Enter a task and a due date');
            return;
          }
          setRows((current) => [
            {
              id: `task-${Date.now()}`,
              task: task.trim(),
              status: 'Open',
              due,
              assignee: assignee.trim() || 'Unassigned',
              priority: 'Medium',
            },
            ...current,
          ]);
          setTask('');
          setDue('');
          notify.success('Task added');
        }}
      >
        <div className="space-y-1">
          <Label htmlFor="hr-task">Task</Label>
          <Input id="hr-task" value={task} onChange={(event) => setTask(event.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="hr-due">Due date</Label>
          <Input
            id="hr-due"
            type="date"
            value={due}
            onChange={(event) => setDue(event.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="hr-assignee">Assigned to</Label>
          <Input
            id="hr-assignee"
            value={assignee}
            onChange={(event) => setAssignee(event.target.value)}
          />
        </div>
        <Button type="submit">Add task</Button>
      </form>
      <AddonTable
        data={visible}
        columns={[
          ...TASK_COLUMNS,
          {
            id: 'actions',
            header: '',
            cell: ({ row }) =>
              row.original.status === 'Completed' ? null : (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setRows((current) =>
                      current.map((item) =>
                        item.id === row.original.id ? { ...item, status: 'Completed' } : item,
                      ),
                    )
                  }
                >
                  Complete
                </Button>
              ),
          },
        ]}
        searchPlaceholder="Search tasks"
        onSearch={setSearch}
        filters={
          <FilterSelect
            label="Statuses"
            value={status}
            options={['Open', 'Pending', 'In progress', 'Completed'].map((value) => ({
              value,
              label: value,
            }))}
            onChange={setStatus}
          />
        }
        getRowId={(row) => row.id}
      />
    </div>
  );
}

function ChecklistPolicies() {
  const [rows, setRows] = useState(POLICIES);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Policy | null>(null);
  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return rows.filter(
      (row) =>
        !needle ||
        row.name.toLowerCase().includes(needle) ||
        row.appliesTo.toLowerCase().includes(needle),
    );
  }, [rows, search]);

  return (
    <div className="space-y-5">
      <AddonTable
        data={visible}
        columns={[
          ...POLICY_COLUMNS,
          {
            id: 'actions',
            header: '',
            cell: ({ row }) => (
              <TableRowIconActions
                onView={() => setEditing(row.original)}
                onEdit={() => setEditing(row.original)}
              />
            ),
          },
        ]}
        searchPlaceholder="Search policies"
        onSearch={setSearch}
        getRowId={(row) => row.id}
      />
      {editing && (
        <form
          className="space-y-3 rounded-xl border bg-card p-4"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const name = String(data.get('name') ?? '').trim();
            if (!name) {
              notify.warning('Enter a policy name');
              return;
            }
            setRows((current) =>
              current.map((row) =>
                row.id === editing.id
                  ? {
                      ...row,
                      name,
                      description: String(data.get('description') ?? ''),
                      items: String(data.get('items') ?? ''),
                      appliesTo: String(data.get('appliesTo') ?? row.appliesTo),
                      status: String(data.get('status') ?? row.status),
                    }
                  : row,
              ),
            );
            setEditing(null);
            notify.success('Policy updated');
          }}
        >
          <h2 className="text-base font-semibold">Edit {editing.name}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="policy-name">Policy name</Label>
              <Input id="policy-name" name="name" defaultValue={editing.name} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="policy-applies">Applies to</Label>
              <Input id="policy-applies" name="appliesTo" defaultValue={editing.appliesTo} />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="policy-description">Description</Label>
              <Textarea
                id="policy-description"
                name="description"
                defaultValue={editing.description}
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="policy-items">Checklist items</Label>
              <Textarea id="policy-items" name="items" defaultValue={editing.items} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="policy-status">Status</Label>
              <Input id="policy-status" name="status" defaultValue={editing.status} />
            </div>
          </div>
          <div className="flex gap-2">
            <Button type="submit">Save</Button>
            <Button type="button" variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

type ChecklistTab = 'tasks' | 'policies';

const TAB_DESCRIPTIONS: Record<ChecklistTab, string> = {
  tasks: 'Day-to-day HR tasks. Changes stay in this session until a checklist API is connected.',
  policies:
    'Policy checklists for HR processes. Edits stay in this session until a policy API is connected.',
};

/** HR checklist with its policies as a second tab. */
function HrChecklistDesk({ initialTab = 'tasks' }: { initialTab?: ChecklistTab }) {
  const [tab, setTab] = useState<ChecklistTab>(initialTab);
  return (
    <AdminPage title="HR checklist" description={TAB_DESCRIPTIONS[tab]}>
      <Tabs value={tab} onValueChange={(value) => setTab(value as ChecklistTab)} className="gap-4">
        <TabsList className="h-auto max-w-full flex-wrap justify-start">
          <TabsTrigger value="tasks" className="px-3">
            Tasks
          </TabsTrigger>
          <TabsTrigger value="policies" className="px-3">
            Checklist policies
          </TabsTrigger>
        </TabsList>
        <TabsContent value="tasks" forceMount className="data-[state=inactive]:hidden">
          <ChecklistTasks />
        </TabsContent>
        <TabsContent value="policies" forceMount className="data-[state=inactive]:hidden">
          <ChecklistPolicies />
        </TabsContent>
      </Tabs>
    </AdminPage>
  );
}

export function HrChecklistPage() {
  return <HrChecklistDesk />;
}

/** The older policy route opens the checklist on its policies tab. */
export function ChecklistPolicyPage() {
  return <HrChecklistDesk initialTab="policies" />;
}
