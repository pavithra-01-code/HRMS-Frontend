import { ArrowDown, ArrowUp, X } from 'lucide-react';
import { useId } from 'react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

import type { ReportField } from '../../types/reports.types';
import { moveItem, toggleColumn } from '../../utils/reportBuilder';

interface ColumnsStepProps {
  fields: readonly ReportField[];
  columns: readonly string[];
  onChange: (columns: string[]) => void;
}

export function ColumnsStep({ fields, columns, onChange }: ColumnsStepProps) {
  const id = useId();
  const byKey = new Map(fields.map((field) => [field.key, field]));

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <section className="min-w-0 space-y-2">
        <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          Available fields
        </h3>
        <div className="grid grid-cols-1 gap-2 rounded-lg border p-3 sm:grid-cols-2">
          {fields.map((field) => {
            const checkboxId = `${id}-${field.key}`;
            return (
              <div key={field.key} className="flex min-w-0 items-center gap-2">
                <Checkbox
                  id={checkboxId}
                  checked={columns.includes(field.key)}
                  onCheckedChange={(checked) =>
                    onChange(toggleColumn(columns, field.key, checked === true))
                  }
                />
                <Label htmlFor={checkboxId} className="min-w-0 font-normal">
                  <span className="truncate">{field.label}</span>
                </Label>
              </div>
            );
          })}
        </div>
      </section>

      <section className="min-w-0 space-y-2">
        <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          Column order · {columns.length} selected
        </h3>
        {columns.length === 0 ? (
          <p className="rounded-lg border border-dashed p-4 text-[13px] text-muted-foreground">
            Tick at least one field to see a preview.
          </p>
        ) : (
          <ol className="divide-y rounded-lg border">
            {columns.map((key, index) => (
              <li key={key} className="flex items-center gap-2 px-3 py-1.5">
                <span className="w-5 text-xs text-muted-foreground tabular-nums">{index + 1}</span>
                <span className="min-w-0 flex-1 truncate text-[13px] font-medium">
                  {byKey.get(key)?.label ?? key}
                </span>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Move ${byKey.get(key)?.label ?? key} up`}
                  disabled={index === 0}
                  onClick={() => onChange(moveItem(columns, index, -1))}
                >
                  <ArrowUp aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Move ${byKey.get(key)?.label ?? key} down`}
                  disabled={index === columns.length - 1}
                  onClick={() => onChange(moveItem(columns, index, 1))}
                >
                  <ArrowDown aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="text-muted-foreground"
                  aria-label={`Remove ${byKey.get(key)?.label ?? key}`}
                  onClick={() => onChange(toggleColumn(columns, key, false))}
                >
                  <X aria-hidden />
                </Button>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
