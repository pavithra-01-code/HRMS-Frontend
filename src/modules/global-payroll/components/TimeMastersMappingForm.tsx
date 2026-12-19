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
import type {
  GlobalPayrollTimeMastersMapping,
  SaveGlobalPayrollTimeMastersMapping,
  TimeMastersFieldMap,
} from '@/services/hrms/globalPayroll';

import {
  useGlobalPayrollLegalEntities,
  useSaveTimeMastersMapping,
  useTimeMastersMapping,
  useTimeMastersMappingDefaults,
} from '../hooks/useGlobalPayroll';

const FIELD_META: { key: keyof TimeMastersFieldMap; label: string; payrollVar: string }[] = [
  { key: 'workingDays', label: 'Working days', payrollVar: 'WorkingDays' },
  { key: 'presentDays', label: 'Present days', payrollVar: 'PresentDays' },
  { key: 'paidLeave', label: 'Paid leave', payrollVar: 'PaidLeave' },
  { key: 'unpaidLeave', label: 'Unpaid leave', payrollVar: 'UnpaidLeave' },
  { key: 'payableDays', label: 'Payable days', payrollVar: 'PayableDays' },
  { key: 'lopDays', label: 'LOP days', payrollVar: 'LopDays' },
  { key: 'overtimeHours', label: 'Overtime hours', payrollVar: 'OvertimeHours' },
  { key: 'holidayHours', label: 'Holiday hours', payrollVar: 'HolidayHours' },
];

const EMPTY_MAP: TimeMastersFieldMap = {
  workingDays: 'WorkingDays',
  presentDays: 'PresentDays',
  paidLeave: 'PaidLeaveDays',
  unpaidLeave: 'UnpaidLeaveDays',
  payableDays: 'PayableDays',
  lopDays: 'LopDays',
  overtimeHours: 'OvertimeHours',
  holidayHours: 'HolidayHours',
};

export function TimeMastersMappingForm({
  legalEntityId: lockedLeId,
  profileId,
  compact,
  onSaved,
}: {
  legalEntityId?: string;
  profileId?: string | null;
  compact?: boolean;
  onSaved?: (row: GlobalPayrollTimeMastersMapping) => void;
}) {
  const [legalEntityId, setLegalEntityId] = useState(lockedLeId ?? '');
  const [mapping, setMapping] = useState<TimeMastersFieldMap>(EMPTY_MAP);
  const [status, setStatus] = useState('Draft');
  const [effectiveFrom, setEffectiveFrom] = useState('');
  const [effectiveTo, setEffectiveTo] = useState('');
  const [mappingId, setMappingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const legalEntities = useGlobalPayrollLegalEntities();
  const defaults = useTimeMastersMappingDefaults();
  const existing = useTimeMastersMapping(legalEntityId || null, profileId);
  const save = useSaveTimeMastersMapping();

  useEffect(() => {
    if (lockedLeId) setLegalEntityId(lockedLeId);
  }, [lockedLeId]);

  useEffect(() => {
    if (existing.data) {
      setMapping(existing.data.mapping);
      setStatus(existing.data.status);
      setEffectiveFrom(existing.data.effectiveFrom?.slice(0, 10) ?? '');
      setEffectiveTo(existing.data.effectiveTo?.slice(0, 10) ?? '');
      setMappingId(existing.data.id);
      setMessage(existing.data.consumptionNote);
    } else if (defaults.data && !existing.isLoading) {
      setMapping(defaults.data);
      setMappingId(null);
      setMessage(
        'Payroll consumes approved attendance snapshots and does NOT recalculate attendance.',
      );
    }
  }, [existing.data, existing.isLoading, defaults.data]);

  function patchField(key: keyof TimeMastersFieldMap, value: string) {
    setMapping((prev) => ({ ...prev, [key]: value }));
  }

  async function onSubmit() {
    setError(null);
    setMessage(null);
    if (!legalEntityId) {
      setError('Select a legal entity.');
      return;
    }

    const payload: SaveGlobalPayrollTimeMastersMapping = {
      id: mappingId,
      legalEntityId,
      profileId: profileId || null,
      mapping,
      status,
      effectiveFrom: effectiveFrom || null,
      effectiveTo: effectiveTo || null,
    };

    try {
      const saved = await save.mutateAsync(payload);
      setMappingId(saved.id);
      setMessage(saved.consumptionNote);
      onSaved?.(saved);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <div className={compact ? 'space-y-3' : 'space-y-4'}>
      {!lockedLeId && (
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Legal entity</Label>
          <Select value={legalEntityId || undefined} onValueChange={setLegalEntityId}>
            <SelectTrigger className="max-w-md">
              <SelectValue placeholder="Select legal entity" />
            </SelectTrigger>
            <SelectContent>
              {(legalEntities.data ?? []).map((e) => (
                <SelectItem key={e.id} value={e.id}>
                  {e.name} ({e.countryCode})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="rounded border border-primary/30 bg-primary/10 px-3 py-2 text-sm text-foreground">
        Mapping config only — does not modify Time Masters or Attendance engines. Payroll consumes
        approved attendance snapshots and does <strong>not</strong> recalculate attendance.
      </div>

      <div className="overflow-hidden rounded-md border">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">Payroll variable</th>
              <th className="px-3 py-2 font-medium">Attendance / Time Masters field</th>
            </tr>
          </thead>
          <tbody>
            {FIELD_META.map((field) => (
              <tr key={field.key} className="border-t">
                <td className="px-3 py-2">
                  <div className="font-medium">{field.label}</div>
                  <div className="text-xs text-muted-foreground">{field.payrollVar}</div>
                </td>
                <td className="px-3 py-2">
                  <Input
                    value={mapping[field.key]}
                    onChange={(e) => patchField(field.key, e.target.value)}
                    className="h-9"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Status</Label>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {['Draft', 'Active', 'Inactive'].map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Effective from</Label>
          <Input
            type="date"
            value={effectiveFrom}
            onChange={(e) => setEffectiveFrom(e.target.value)}
            className="w-40"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Effective to</Label>
          <Input
            type="date"
            value={effectiveTo}
            onChange={(e) => setEffectiveTo(e.target.value)}
            className="w-40"
          />
        </div>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
      {message && <p className="text-sm text-muted-foreground">{message}</p>}

      <Button type="button" onClick={onSubmit} disabled={save.isPending || !legalEntityId}>
        {save.isPending ? 'Saving…' : 'Save mapping'}
      </Button>
    </div>
  );
}
