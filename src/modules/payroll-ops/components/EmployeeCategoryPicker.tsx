import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, ChevronDown, Plus, X } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  payrollSetupApi,
  payrollSetupKeys,
  type CompensationCategoryOption,
} from '@/services/hrms/payrollSetup';
import { notify } from '@/services/notification/toast.service';

import {
  categoryLabel,
  isAllEmployeeCategories,
  toggleEmployeeCategories,
} from '../utils/payrollConfiguration';

type Props = {
  options: CompensationCategoryOption[];
  value: string[];
  disabled?: boolean;
  onChange: (next: string[]) => void;
};

function toCode(raw: string) {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 50);
}

export function EmployeeCategoryPicker({ options, value, disabled, onChange }: Props) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const allSelected = isAllEmployeeCategories(value, options.length);

  const create = useMutation({
    mutationFn: () =>
      payrollSetupApi.createEmployeeCategory({
        code: toCode(code || name),
        name: name.trim() || toCode(code),
      }),
    onSuccess: async (created) => {
      notify.success(`Category “${created.name}” added`);
      await queryClient.invalidateQueries({ queryKey: payrollSetupKeys.lookups });
      const nextOptions = options.some((row) => row.code.toLowerCase() === created.code.toLowerCase())
        ? options
        : [...options, created];
      onChange(toggleEmployeeCategories(value, created.code, nextOptions));
      setCode('');
      setName('');
      setAdding(false);
    },
    onError: (error) => notify.error(error, 'Could not add category'),
  });

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            disabled={disabled}
            className="h-9 w-full justify-between font-normal"
          >
            <span className="truncate text-left">{categoryLabel(value, options)}</span>
            <ChevronDown className="size-4 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] p-2">
          <div className="max-h-56 space-y-0.5 overflow-y-auto">
            <button
              type="button"
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted"
              onClick={() => onChange([])}
            >
              <Check className={`size-4 shrink-0 ${allSelected ? 'opacity-100' : 'opacity-0'}`} />
              <span>All Employees</span>
            </button>
            {options.map((option) => {
              const selected =
                !allSelected && value.some((item) => item.toLowerCase() === option.code.toLowerCase());
              return (
                <button
                  key={option.code}
                  type="button"
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted"
                  onClick={() => onChange(toggleEmployeeCategories(value, option.code, options))}
                >
                  <Check className={`size-4 shrink-0 ${selected ? 'opacity-100' : 'opacity-0'}`} />
                  <span>{option.name}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-2 border-t pt-2">
            {!adding ? (
              <button
                type="button"
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm font-medium text-primary hover:bg-muted"
                onClick={() => setAdding(true)}
              >
                <Plus className="size-4" />
                Others — add custom category
              </button>
            ) : (
              <div className="space-y-2 rounded-md border bg-muted/30 p-2">
                <p className="text-xs font-medium text-muted-foreground">Custom category</p>
                <div className="space-y-1">
                  <Label className="text-xs">Name</Label>
                  <Input
                    value={name}
                    placeholder="e.g. Consultant"
                    onChange={(event) => {
                      const next = event.target.value;
                      setName(next);
                      if (!code || code === toCode(name)) setCode(toCode(next));
                    }}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Code</Label>
                  <Input
                    value={code}
                    placeholder="CONSULTANT"
                    onChange={(event) => setCode(toCode(event.target.value))}
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    disabled={create.isPending}
                    onClick={() => {
                      setAdding(false);
                      setCode('');
                      setName('');
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="flex-1"
                    disabled={create.isPending || (!name.trim() && !code.trim())}
                    onClick={() => create.mutate()}
                  >
                    {create.isPending ? 'Saving…' : 'Add'}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </PopoverContent>
      </Popover>

      {!allSelected && value.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {value.map((item) => {
            const option = options.find((row) => row.code.toLowerCase() === item.toLowerCase());
            const label = option?.name ?? item;
            return (
              <span
                key={item}
                className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs"
              >
                {label}
                <button
                  type="button"
                  aria-label={`Remove ${label}`}
                  className="rounded-full p-0.5 hover:bg-background"
                  disabled={disabled}
                  onClick={() => onChange(toggleEmployeeCategories(value, item, options))}
                >
                  <X className="size-3" />
                </button>
              </span>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
