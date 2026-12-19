import { useEffect, useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { globalPayrollApi } from '@/services/hrms/globalPayroll';

import { PAYROLL_FREQUENCIES } from '../constants/globalPayroll.constants';
import {
  useBulkAssignEmployeePayrollSetup,
  useEmployeePayrollSetupEmployees,
  useGlobalPayrollConfigurationProfiles,
  useGlobalPayrollLegalEntities,
  useGlobalPayrollOrganizations,
  useGlobalPayrollSalaryStructures,
} from '../hooks/useGlobalPayroll';

export function BulkAssignEmployeePayrollDialog({
  open,
  onOpenChange,
  defaults,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaults?: {
    organizationId?: string;
    legalEntityId?: string;
    countryCode?: string;
    currencyCode?: string;
  };
}) {
  const [organizationId, setOrganizationId] = useState(defaults?.organizationId ?? '');
  const [legalEntityId, setLegalEntityId] = useState(defaults?.legalEntityId ?? '');
  const [countryCode, setCountryCode] = useState(defaults?.countryCode ?? '');
  const [currencyCode, setCurrencyCode] = useState(defaults?.currencyCode ?? '');
  const [configurationProfileId, setConfigurationProfileId] = useState('');
  const [salaryStructureId, setSalaryStructureId] = useState('');
  const [payFrequency, setPayFrequency] = useState('Monthly');
  const [baseSalary, setBaseSalary] = useState('0');
  const [payrollGroup, setPayrollGroup] = useState('');
  const [effectiveFrom, setEffectiveFrom] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const organizations = useGlobalPayrollOrganizations();
  const legalEntities = useGlobalPayrollLegalEntities();
  const employees = useEmployeePayrollSetupEmployees({
    search: search || undefined,
    legalEntityId: legalEntityId || defaults?.legalEntityId || undefined,
    organizationId: organizationId || defaults?.organizationId || undefined,
  });
  const profiles = useGlobalPayrollConfigurationProfiles(
    organizationId || legalEntityId
      ? {
          organizationId: organizationId || undefined,
          legalEntityId: legalEntityId || undefined,
          status: 'Published',
        }
      : { status: 'Published' },
  );
  const structures = useGlobalPayrollSalaryStructures(
    countryCode
      ? {
          countryCode,
          status: 'Published',
        }
      : undefined,
  );
  const bulk = useBulkAssignEmployeePayrollSetup();

  const filteredLes = useMemo(() => {
    const rows = legalEntities.data ?? [];
    if (!organizationId) return rows;
    return rows.filter((e) => e.organizationId === organizationId);
  }, [legalEntities.data, organizationId]);

  const compatibleProfiles = useMemo(() => {
    const rows = profiles.data ?? [];
    return rows.filter((p) => {
      if (p.status !== 'Published' && p.status !== 'Active') return false;
      if (legalEntityId && p.legalEntityId && p.legalEntityId !== legalEntityId) return false;
      if (organizationId && p.organizationId && p.organizationId !== organizationId) return false;
      if (countryCode && p.countryCode && p.countryCode.toUpperCase() !== countryCode.toUpperCase()) {
        return false;
      }
      return true;
    });
  }, [profiles.data, legalEntityId, organizationId, countryCode]);

  const selectedProfile = compatibleProfiles.find((p) => p.id === configurationProfileId);

  useEffect(() => {
    if (
      configurationProfileId &&
      !compatibleProfiles.some((p) => p.id === configurationProfileId)
    ) {
      setConfigurationProfileId('');
    }
  }, [compatibleProfiles, configurationProfileId]);

  async function handleProfileChange(profileId: string) {
    setConfigurationProfileId(profileId);
    if (!profileId) return;
    const prof = compatibleProfiles.find((p) => p.id === profileId);
    if (prof) {
      if (prof.countryCode) setCountryCode(prof.countryCode);
      if (prof.currencyCode) setCurrencyCode(prof.currencyCode);
    }
    try {
      const bindings = await globalPayrollApi.resolveEmployeePayrollConfigurationProfile(profileId);
      if (bindings.countryCode) setCountryCode(bindings.countryCode);
      if (bindings.currencyCode) setCurrencyCode(bindings.currencyCode);
      if (bindings.availableSalaryStructureIds?.length === 1 && bindings.availableSalaryStructureIds[0]) {
        setSalaryStructureId(bindings.availableSalaryStructureIds[0]);
      }
    } catch {
      // ignore, retain current values
    }
  }

  function toggle(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function selectAll() {
    const ids = (employees.data ?? []).map((e) => e.id);
    setSelected(ids);
  }

  function deselectAll() {
    setSelected([]);
  }

  async function onSubmit() {
    setError(null);
    setMessage(null);
    try {
      const result = await bulk.mutateAsync({
        employeeIds: selected,
        organizationId,
        legalEntityId,
        configurationProfileId: configurationProfileId || null,
        countryCode: countryCode.trim().toUpperCase(),
        currencyCode: currencyCode.trim().toUpperCase(),
        payFrequency,
        salaryStructureId: salaryStructureId || null,
        baseSalary: Number(baseSalary || 0),
        payrollGroup: payrollGroup || null,
        effectiveFrom: effectiveFrom || null,
        status: 'Active',
      });
      const parts = [
        `Created ${result.createdCount}`,
        `skipped ${result.skippedCount}`,
        `eligible ${result.eligibleCount ?? result.createdCount}`,
      ];
      if ((result.incompatibleEmployees?.length ?? 0) > 0) {
        parts.push(`incompatible: ${result.incompatibleEmployees!.slice(0, 2).join(' · ')}`);
      }
      if ((result.failures?.length ?? 0) > 0) {
        parts.push(`failures: ${result.failures!.slice(0, 2).join(' · ')}`);
      } else if (result.warnings.length) {
        parts.push(`notes: ${result.warnings.slice(0, 2).join(' · ')}`);
      }
      setMessage(parts.join('. ') + '.');
      if (result.createdCount > 0) {
        setSelected([]);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  const canSubmit =
    selected.length > 0 &&
    !!legalEntityId &&
    !!organizationId &&
    !!configurationProfileId &&
    !!salaryStructureId &&
    !!effectiveFrom &&
    !!countryCode &&
    !!currencyCode;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Bulk assign payroll setup</DialogTitle>
          <DialogDescription>
            Assign a published Configuration Profile, salary structure, and effective date to eligible
            employees. Existing open assignments are never overwritten.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Organization</Label>
              <Select
                value={organizationId || undefined}
                onValueChange={(v) => {
                  setOrganizationId(v);
                  setLegalEntityId('');
                  setConfigurationProfileId('');
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Organization" />
                </SelectTrigger>
                <SelectContent>
                  {(organizations.data ?? []).map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Legal entity</Label>
              <Select
                value={legalEntityId || undefined}
                onValueChange={(v) => {
                  const le = filteredLes.find((e) => e.id === v);
                  setLegalEntityId(v);
                  setConfigurationProfileId('');
                  if (le) {
                    setCountryCode(le.countryCode);
                    setCurrencyCode(le.currencyCode);
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Legal entity" />
                </SelectTrigger>
                <SelectContent>
                  {filteredLes.map((e) => (
                    <SelectItem key={e.id} value={e.id}>
                      {e.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Country</Label>
              <Input
                value={countryCode}
                onChange={(e) => {
                  setCountryCode(e.target.value);
                  setConfigurationProfileId('');
                  setSalaryStructureId('');
                }}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Currency</Label>
              <Input value={currencyCode} onChange={(e) => setCurrencyCode(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Frequency</Label>
              <Select value={payFrequency} onValueChange={setPayFrequency}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAYROLL_FREQUENCIES.map((f) => (
                    <SelectItem key={f.value} value={f.value}>
                      {f.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Published Configuration Profile</Label>
            <Select
              value={configurationProfileId || undefined}
              onValueChange={(v) => void handleProfileChange(v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select published profile" />
              </SelectTrigger>
              <SelectContent>
                {compatibleProfiles.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.countryPackName} · {p.versionLabel} ({p.status})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedProfile && (
              <p className="text-[11px] text-muted-foreground">
                Version {selectedProfile.versionLabel ?? '—'} · {selectedProfile.countryCode ?? countryCode}
              </p>
            )}
            {compatibleProfiles.length === 0 && (
              <p className="text-[11px] text-amber-700">
                No compatible published profiles for this organization / LE / country.
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Salary structure</Label>
            <Select value={salaryStructureId || undefined} onValueChange={setSalaryStructureId}>
              <SelectTrigger>
                <SelectValue placeholder="Select salary structure" />
              </SelectTrigger>
              <SelectContent>
                {(structures.data ?? []).map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.code} — {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {configurationProfileId && !structures.isLoading && (structures.data ?? []).length === 0 && (
              <p className="text-[11px] text-amber-700">
                No active salary structures found for country {countryCode || 'selected'}.
              </p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Base salary</Label>
              <Input
                type="number"
                value={baseSalary}
                onChange={(e) => setBaseSalary(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Payroll group</Label>
              <Input value={payrollGroup} onChange={(e) => setPayrollGroup(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Effective from</Label>
              <Input
                type="date"
                value={effectiveFrom}
                onChange={(e) => setEffectiveFrom(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs">Employees ({selected.length} selected)</Label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={selectAll}
                  className="text-[11px] text-primary hover:underline"
                  disabled={!employees.data?.length}
                >
                  Select all
                </button>
                <span className="text-muted-foreground text-[11px]">·</span>
                <button
                  type="button"
                  onClick={deselectAll}
                  className="text-[11px] text-muted-foreground hover:underline"
                  disabled={selected.length === 0}
                >
                  Clear
                </button>
              </div>
            </div>
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search employees…"
            />
            <div className="max-h-48 overflow-y-auto rounded border">
              {(employees.data ?? []).map((e) => (
                <label
                  key={e.id}
                  className="flex cursor-pointer items-center gap-2 border-b px-3 py-2 text-sm last:border-b-0 hover:bg-muted/40"
                >
                  <input
                    type="checkbox"
                    checked={selected.includes(e.id)}
                    onChange={() => toggle(e.id)}
                  />
                  <span className="font-medium">{e.employeeCode}</span>
                  <span className="text-muted-foreground">{e.fullName}</span>
                  <span className="ml-auto text-xs text-muted-foreground">{e.employmentStatus}</span>
                </label>
              ))}
              {(employees.data ?? []).length === 0 && (
                <p className="px-3 py-4 text-sm text-muted-foreground">No employees found.</p>
              )}
            </div>
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
          {message && <p className="text-sm text-emerald-700">{message}</p>}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button type="button" onClick={onSubmit} disabled={bulk.isPending || !canSubmit}>
            {bulk.isPending ? 'Assigning…' : `Assign ${selected.length}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
