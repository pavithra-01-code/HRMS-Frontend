import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import type { GlobalPayrollEmployeeFieldDefinition } from '@/services/hrms/globalPayroll';

import {
  useCountryPackEmployeeFieldSchema,
  useSaveCountryPackEmployeeFieldSchema,
} from '../hooks/useGlobalPayroll';

const DATA_TYPES = [
  'Text',
  'Number',
  'Decimal',
  'Date',
  'Boolean',
  'Dropdown',
  'MultiSelect',
  'Document',
] as const;

function emptyField(order: number): GlobalPayrollEmployeeFieldDefinition {
  return {
    key: '',
    label: '',
    dataType: 'Text',
    required: false,
    options: [],
    sensitive: false,
    visibleWhen: null,
    accessLevel: 'HR',
    effectiveFromRequired: false,
    description: '',
    defaultValue: '',
    validationRegex: '',
    minValue: null,
    maxValue: null,
    jurisdiction: '',
    applicability: 'Employee',
    documentRequired: false,
    displayOrder: order,
    schemaVersion: 'v1',
  };
}

export function CountryPackFieldSchemaEditor({
  packId,
  versionId,
  countryCode,
  readOnly,
}: {
  packId: string;
  versionId?: string | null;
  countryCode: string;
  readOnly?: boolean;
}) {
  const schemaQuery = useCountryPackEmployeeFieldSchema(packId, versionId ?? undefined);
  const save = useSaveCountryPackEmployeeFieldSchema();
  const [fields, setFields] = useState<GlobalPayrollEmployeeFieldDefinition[]>([]);
  const [schemaVersion, setSchemaVersion] = useState('v1');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (schemaQuery.data) {
      setFields(schemaQuery.data.map((f, i) => ({ ...f, displayOrder: f.displayOrder || i + 1 })));
    }
  }, [schemaQuery.data]);

  function update(index: number, patch: Partial<GlobalPayrollEmployeeFieldDefinition>) {
    setFields((prev) => prev.map((f, i) => (i === index ? { ...f, ...patch } : f)));
  }

  function addField() {
    setFields((prev) => [...prev, emptyField(prev.length + 1)]);
  }

  function removeField(index: number) {
    setFields((prev) => prev.filter((_, i) => i !== index));
  }

  async function onSave() {
    setError(null);
    setMessage(null);
    try {
      await save.mutateAsync({
        packId,
        payload: {
          versionId: versionId || null,
          schemaVersion,
          fields: fields.map((f, i) => ({
            ...f,
            key: f.key.trim(),
            label: f.label.trim(),
            displayOrder: f.displayOrder || i + 1,
            options:
              f.dataType === 'Dropdown' || f.dataType === 'MultiSelect'
                ? (f.options ?? []).map((o) => o.trim()).filter(Boolean)
                : null,
          })),
        },
      });
      setMessage('Field schema saved.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function loadCatalogDefaults() {
    setError(null);
    try {
      // Backend falls back to catalog when version schema is empty; force refresh after clear is not available,
      // so seed from the employee field-schema endpoint for this country without a profile.
      const { globalPayrollApi } = await import('@/services/hrms/globalPayroll');
      const defaults = await globalPayrollApi.getEmployeePayrollFieldSchema(countryCode);
      setFields(defaults.map((f, i) => ({ ...f, displayOrder: f.displayOrder || i + 1 })));
      setMessage(`Loaded ${defaults.length} catalog default field(s) for ${countryCode}. Save to persist.`);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  if (schemaQuery.isLoading) {
    return <p className="text-sm text-muted-foreground">Loading field schema…</p>;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <div className="space-y-1">
          <Label className="text-xs">Schema version</Label>
          <Input
            className="h-8 w-28"
            value={schemaVersion}
            onChange={(e) => setSchemaVersion(e.target.value)}
            disabled={readOnly}
          />
        </div>
        {!readOnly && (
          <>
            <Button type="button" size="sm" variant="outline" onClick={loadCatalogDefaults}>
              Load catalog defaults
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={addField}>
              <Plus className="mr-1 size-3.5" />
              Add field
            </Button>
            <Button type="button" size="sm" onClick={onSave} disabled={save.isPending || fields.length === 0}>
              {save.isPending ? 'Saving…' : 'Save schema'}
            </Button>
          </>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        Define employee payroll fields for this country pack version. Future countries can ship new fields
        here without code changes. Employee forms load the schema from the assigned published Configuration
        Profile.
      </p>

      <div className="space-y-3">
        {fields.map((field, index) => (
          <div key={`${field.key}-${index}`} className="space-y-2 rounded-xl border p-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">Field code</Label>
                <Input
                  value={field.key}
                  onChange={(e) => update(index, { key: e.target.value })}
                  placeholder="xx.fieldCode"
                  disabled={readOnly}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Label</Label>
                <Input
                  value={field.label}
                  onChange={(e) => update(index, { label: e.target.value })}
                  disabled={readOnly}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">Data type</Label>
                <Select
                  value={field.dataType}
                  onValueChange={(v) => update(index, { dataType: v })}
                  disabled={readOnly}
                >
                  <SelectTrigger className="h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DATA_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Applicability</Label>
                <Select
                  value={field.applicability || 'Employee'}
                  onValueChange={(v) => update(index, { applicability: v })}
                  disabled={readOnly}
                >
                  <SelectTrigger className="h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Employee">Employee</SelectItem>
                    <SelectItem value="Employer">Employer</SelectItem>
                    <SelectItem value="Both">Both</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Display order</Label>
                <Input
                  type="number"
                  className="h-8"
                  value={field.displayOrder ?? index + 1}
                  onChange={(e) => update(index, { displayOrder: Number(e.target.value || 0) })}
                  disabled={readOnly}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Description</Label>
              <Input
                value={field.description ?? ''}
                onChange={(e) => update(index, { description: e.target.value })}
                disabled={readOnly}
              />
            </div>

            {(field.dataType === 'Dropdown' || field.dataType === 'MultiSelect') && (
              <div className="space-y-1">
                <Label className="text-xs">Options (comma-separated)</Label>
                <Input
                  value={(field.options ?? []).join(', ')}
                  onChange={(e) =>
                    update(index, {
                      options: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                    })
                  }
                  disabled={readOnly}
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">Default value</Label>
                <Input
                  value={field.defaultValue ?? ''}
                  onChange={(e) => update(index, { defaultValue: e.target.value })}
                  disabled={readOnly}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Validation regex</Label>
                <Input
                  value={field.validationRegex ?? ''}
                  onChange={(e) => update(index, { validationRegex: e.target.value })}
                  disabled={readOnly}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">Min</Label>
                <Input
                  type="number"
                  value={field.minValue ?? ''}
                  onChange={(e) =>
                    update(index, {
                      minValue: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  disabled={readOnly}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Max</Label>
                <Input
                  type="number"
                  value={field.maxValue ?? ''}
                  onChange={(e) =>
                    update(index, {
                      maxValue: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  disabled={readOnly}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Jurisdiction</Label>
                <Input
                  value={field.jurisdiction ?? ''}
                  onChange={(e) => update(index, { jurisdiction: e.target.value })}
                  disabled={readOnly}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Conditional visibility (field=value)</Label>
              <Input
                value={field.visibleWhen ?? ''}
                onChange={(e) => update(index, { visibleWhen: e.target.value || null })}
                placeholder="otherField=Yes"
                disabled={readOnly}
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={field.required}
                  onChange={(e) => update(index, { required: e.target.checked })}
                  disabled={readOnly}
                />
                Required
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={field.sensitive}
                  onChange={(e) => update(index, { sensitive: e.target.checked })}
                  disabled={readOnly}
                />
                Sensitive
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={field.documentRequired}
                  onChange={(e) => update(index, { documentRequired: e.target.checked })}
                  disabled={readOnly}
                />
                Document required
              </label>
              {!readOnly && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="ml-auto text-destructive"
                  onClick={() => removeField(index)}
                >
                  <Trash2 className="mr-1 size-3.5" />
                  Remove
                </Button>
              )}
            </div>
          </div>
        ))}

        {fields.length === 0 && (
          <p className="rounded-xl border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
            No fields yet. Load catalog defaults or add a field.
          </p>
        )}
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
      {message && <p className="text-sm text-emerald-700">{message}</p>}
    </div>
  );
}
