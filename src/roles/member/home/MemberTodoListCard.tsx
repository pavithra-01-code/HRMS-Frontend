import { Plus } from 'lucide-react';
import { useState } from 'react';

import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';

import { SectionCard } from '../components/SectionCard';

interface TodoItem {
  id: string;
  label: string;
  due?: string;
  done?: boolean;
}

const INITIAL: TodoItem[] = [];

export function MemberTodoListCard() {
  const [items, setItems] = useState(INITIAL);
  const open = items.filter((item) => !item.done).length;

  return (
    <SectionCard
      title="To-do list"
      description={`${open} open · personal tasks and reminders`}
      className="h-full"
      action={
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 text-[13px]"
          onClick={() => notify.info('New task', 'Personal to-dos stay on this device until a tasks API is available.')}
        >
          <Plus aria-hidden />
          New
        </Button>
      }
    >
      <ul className="space-y-2">
        {items.map((item) => (
          <li
            key={item.id}
            className={cn(
              'flex items-start gap-3 rounded-lg border px-3 py-2.5 text-sm',
              item.done && 'opacity-70',
            )}
          >
            <Checkbox
              checked={Boolean(item.done)}
              aria-label={`Mark ${item.label} as done`}
              onCheckedChange={(checked) =>
                setItems((current) =>
                  current.map((row) =>
                    row.id === item.id ? { ...row, done: checked === true } : row,
                  ),
                )
              }
              className="mt-0.5"
            />
            <div className="min-w-0 flex-1">
              <p className={cn('font-medium', item.done && 'line-through')}>{item.label}</p>
              {item.due && (
                <p className="text-xs text-muted-foreground">Due {item.due}</p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
