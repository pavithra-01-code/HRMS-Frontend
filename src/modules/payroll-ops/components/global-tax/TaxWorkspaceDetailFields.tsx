import { useQuery } from '@tanstack/react-query';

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
import { payrollSetupApi, type PayrollComponentRow } from '@/services/hrms/payrollSetup';

import { SCREEN_FIELDS, type ScreenField } from './taxWorkspaceScreenSchemas';

type Props = {
  screenKey: string;
  payload: Record<string, unknown>;
  disabled?: boolean;
  /** When set, only render fields belonging to this schema section (drawer tab). */
  sectionFilter?: string;
  onChange: (next: Record<string, unknown>) => void;
};

export function TaxWorkspaceDetailFields({
  screenKey,
  payload,
  disabled,
  sectionFilter,
  onChange,
}: Props) {
  const fields = SCREEN_FIELDS[screenKey] ?? [];
  const components = useQuery({
    queryKey: ['payroll-setup', 'components', 'tax-mapping'],
    queryFn: () => payrollSetupApi.components(),
    enabled: fields.some((f) => f.kind === 'component'),
  });

  if (fields.length === 0) {
    return (
      <div className="space-y-1.5">
        <Label>Description</Label>
        <Textarea
          rows={3}
          disabled={disabled}
          value={String(payload.description ?? '')}
          onChange={(e) => onChange({ ...payload, description: e.target.value })}
        />
      </div>
    );
  }

  const sections = groupBySection(fields).filter(([section]) =>
    sectionFilter ? section === sectionFilter : true,
  );

  if (sections.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">No fields in this section.</p>
    );
  }

  return (
    <div className="space-y-5">
      {sections.map(([section, sectionFields]) => (
        <div key={section} className="space-y-3">
          {!sectionFilter ? (
            <h3 className="text-sm font-semibold text-foreground">{section}</h3>
          ) : null}
          <div className="grid gap-3 sm:grid-cols-2">
            {sectionFields.map((field) => (
              <div
                key={field.key}
                className={field.kind === 'textarea' || field.kind === 'component' ? 'sm:col-span-2' : undefined}
              >
                <FieldControl
                  field={field}
                  value={payload[field.key]}
                  disabled={disabled}
                  components={components.data ?? []}
                  onChange={(value) => {
                    const next = { ...payload, [field.key]: value };
                    if (field.kind === 'component' && typeof value === 'string') {
                      const match = (components.data ?? []).find((c) => c.code === value);
                      if (match) {
                        next.payrollComponentCode = match.code;
                        next.payrollComponentId = match.id;
                        next.payrollComponentName = match.name;
                        next.componentType = match.componentType;
                      }
                    }
                    onChange(next);
                  }}
                />
                {field.hint ? (
                  <p className="mt-1 text-xs text-muted-foreground">{field.hint}</p>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function FieldControl({
  field,
  value,
  disabled,
  components,
  onChange,
}: {
  field: ScreenField;
  value: unknown;
  disabled?: boolean;
  components: PayrollComponentRow[];
  onChange: (value: unknown) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label>
        {field.label}
        {field.required ? <span className="text-destructive"> *</span> : null}
      </Label>
      {field.kind === 'textarea' ? (
        <Textarea
          rows={3}
          disabled={disabled}
          value={String(value ?? '')}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : field.kind === 'number' ? (
        <Input
          type="number"
          disabled={disabled}
          value={value === null || value === undefined ? '' : String(value)}
          onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
        />
      ) : field.kind === 'toggle' ? (
        <Select
          value={value ? 'true' : 'false'}
          disabled={disabled}
          onValueChange={(v) => onChange(v === 'true')}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="true">Yes</SelectItem>
            <SelectItem value="false">No</SelectItem>
          </SelectContent>
        </Select>
      ) : field.kind === 'select' ? (
        <Select
          value={String(value || '') || undefined}
          disabled={disabled}
          onValueChange={onChange}
        >
          <SelectTrigger>
            <SelectValue placeholder={`Select ${field.label.toLowerCase()}`} />
          </SelectTrigger>
          <SelectContent>
            {(field.options ?? []).map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : field.kind === 'component' ? (
        <Select
          value={String(value || '') || undefined}
          disabled={disabled}
          onValueChange={onChange}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select payroll component" />
          </SelectTrigger>
          <SelectContent>
            {components.map((c) => (
              <SelectItem key={c.id} value={c.code}>
                {c.code} — {c.name} ({c.componentType})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <Input
          disabled={disabled}
          value={String(value ?? '')}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </div>
  );
}

function groupBySection(fields: ScreenField[]): [string, ScreenField[]][] {
  const map = new Map<string, ScreenField[]>();
  for (const field of fields) {
    const section = field.section ?? 'Details';
    const list = map.get(section) ?? [];
    list.push(field);
    map.set(section, list);
  }
  return [...map.entries()];
}
