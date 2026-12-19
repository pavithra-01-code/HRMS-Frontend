import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import { IMPORT_FIELDS, type ImportFieldKey } from '../../constants/lifecycle.constants';
import type { ColumnMapping } from '../../utils/importEmployees';

const UNMAPPED = 'unmapped';

interface ImportMappingStepProps {
  headers: readonly string[];
  sample: readonly string[];
  mapping: ColumnMapping;
  onChange: (mapping: ColumnMapping) => void;
}

/** One row per import field: which file column feeds it, with a sample value from row one. */
export function ImportMappingStep({ headers, sample, mapping, onChange }: ImportMappingStepProps) {
  function setColumn(key: ImportFieldKey, value: string) {
    onChange({ ...mapping, [key]: value === UNMAPPED ? undefined : Number(value) });
  }

  return (
    <div className="overflow-hidden rounded-lg border">
      <div className="hidden grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1fr)] gap-4 bg-muted/60 px-4 py-2.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase sm:grid">
        <span>Field</span>
        <span>Column in your file</span>
        <span>Sample value</span>
      </div>
      <ul className="divide-y">
        {IMPORT_FIELDS.map((field) => {
          const column = mapping[field.key];
          const id = `import-map-${field.key}`;
          return (
            <li
              key={field.key}
              className="grid items-center gap-x-4 gap-y-2 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1fr)]"
            >
              <label htmlFor={id} className="text-sm font-medium">
                {field.label}
                {field.required ? (
                  <span className="text-destructive" aria-hidden>
                    {' '}
                    *
                  </span>
                ) : (
                  <span className="text-xs font-normal text-muted-foreground"> (optional)</span>
                )}
              </label>
              <Select
                value={column === undefined ? UNMAPPED : String(column)}
                onValueChange={(value) => setColumn(field.key, value)}
              >
                <SelectTrigger
                  id={id}
                  className="w-full"
                  aria-invalid={field.required && column === undefined}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={UNMAPPED}>Not mapped</SelectItem>
                  {headers.map((header, index) => (
                    <SelectItem key={`${header}-${index}`} value={String(index)}>
                      {header || `Column ${index + 1}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <span className="truncate text-[13px] text-muted-foreground">
                {column === undefined ? '—' : sample[column] || '(empty)'}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
