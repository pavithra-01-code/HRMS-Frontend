import { Plus, SlidersHorizontal } from 'lucide-react';
import { useMemo, useState } from 'react';

import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import { Button } from '@/components/ui/button';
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
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';

import { TeamLeadScreen } from '../components/TeamLeadScreen';

type ColumnId = 'todo' | 'progress' | 'review' | 'done';

interface Task {
  id: string;
  title: string;
  tag: string;
  owner: string;
  due: string;
  dueTone: StatusTone;
  column: ColumnId;
}

const COLUMNS: Array<{ id: ColumnId; label: string; tone: StatusTone }> = [
  { id: 'todo', label: 'To do', tone: 'neutral' },
  { id: 'progress', label: 'In progress', tone: 'info' },
  { id: 'review', label: 'In review', tone: 'warning' },
  { id: 'done', label: 'Done', tone: 'success' },
];

const TASKS: Task[] = [];

const OWNERS: string[] = [];

function isColumn(value: string): value is ColumnId {
  return COLUMNS.some((column) => column.id === value);
}

/** TL-10 · Task board. Cards move between columns locally. */
export default function TaskBoard() {
  const [tasks, setTasks] = useState(TASKS);
  const [owner, setOwner] = useState<string>('all');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [creating, setCreating] = useState<ColumnId | null>(null);
  const [title, setTitle] = useState('');
  const [tag, setTag] = useState('Feature');
  const [assignee, setAssignee] = useState('');
  const [due, setDue] = useState('');

  const visible = useMemo(
    () => tasks.filter((task) => owner === 'all' || task.owner === owner),
    [tasks, owner],
  );

  function move(id: string, column: ColumnId) {
    setTasks((current) => current.map((task) => (task.id === id ? { ...task, column } : task)));
  }

  function addTask(column: ColumnId) {
    const nextTitle = title.trim();
    if (!nextTitle) {
      notify.warning('Enter a task title');
      return;
    }
    setTasks((current) => [
      ...current,
      {
        id: `${column}-${current.length}`,
        title: nextTitle,
        tag,
        owner: assignee,
        due,
        dueTone: 'neutral',
        column,
      },
    ]);
    setTitle('');
    setCreating(null);
    notify.success('Task added');
  }

  return (
    <TeamLeadScreen
      title="Task board"
      description="Lightweight tasks for the squad. Drag cards between columns; Jira issues sync both ways."
      actions={
        <>
          <Button variant="outline" onClick={() => setFiltersOpen(true)}>
            <SlidersHorizontal aria-hidden /> Filters
          </Button>
          <Button onClick={() => setCreating('todo')}>
            <Plus aria-hidden /> New task
          </Button>
        </>
      }
    >
      <div className="grid min-w-0 gap-4 xl:grid-cols-4">
        {COLUMNS.map((column) => {
          const cards = visible.filter((task) => task.column === column.id);
          return (
            <section
              key={column.id}
              className="rounded-xl border bg-card p-3"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                const id = event.dataTransfer.getData('text/plain');
                if (id) move(id, column.id);
              }}
            >
              <header className="mb-3 flex items-center justify-between">
                <StatusBadge label={column.label} tone={column.tone} />
                <span className="text-sm text-muted-foreground">{cards.length}</span>
              </header>
              <ul className="space-y-2">
                {cards.map((task) => (
                  <li
                    key={task.id}
                    draggable
                    onDragStart={(event) => event.dataTransfer.setData('text/plain', task.id)}
                    className="cursor-grab rounded-lg border bg-background p-3"
                  >
                    <StatusBadge label={task.tag} tone="neutral" dot={false} />
                    <p className="mt-2 text-sm font-medium">{task.title}</p>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <PersonAvatar name={task.owner} size="sm" />
                      <span
                        className={cn('text-xs', task.dueTone === 'danger' && 'text-destructive')}
                      >
                        {task.due}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
              <Button
                variant="outline"
                className="mt-3 w-full border-dashed"
                onClick={() => setCreating(column.id)}
              >
                <Plus aria-hidden /> Add task
              </Button>
            </section>
          );
        })}
      </div>

      <Dialog open={filtersOpen} onOpenChange={setFiltersOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Filters</DialogTitle>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label>Owner</Label>
            <Select value={owner} onValueChange={setOwner}>
              <SelectTrigger aria-label="Owner">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All owners</SelectItem>
                {OWNERS.map((name) => (
                  <SelectItem key={name} value={name}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button
              onClick={() => {
                setFiltersOpen(false);
                notify.success(owner === 'all' ? 'Showing every owner' : `Showing ${owner}`);
              }}
            >
              Apply
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <CompactFormSheet
        open={creating !== null}
        onOpenChange={(open) => !open && setCreating(null)}
        title="New task"
        footer={<Button onClick={() => creating && addTask(creating)}>Add task</Button>}
      >
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="task-title">Title</Label>
            <Input
              id="task-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="task-tag">Tag</Label>
            <Input id="task-tag" value={tag} onChange={(event) => setTag(event.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Owner</Label>
            <Select value={assignee} onValueChange={setAssignee}>
              <SelectTrigger aria-label="Assignee">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {OWNERS.map((name) => (
                  <SelectItem key={name} value={name}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="task-due">Due</Label>
            <Input id="task-due" value={due} onChange={(event) => setDue(event.target.value)} />
          </div>
          {creating && isColumn(creating) && (
            <p className="text-xs text-muted-foreground">
              Adds to {COLUMNS.find((column) => column.id === creating)?.label}
            </p>
          )}
        </div>
      </CompactFormSheet>
    </TeamLeadScreen>
  );
}
