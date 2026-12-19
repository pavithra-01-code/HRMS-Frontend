import { Info, Loader2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog';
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
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  globalPayrollApi,
  type GlobalPayrollEmployeePayrollSetupDetail,
  type SaveGlobalPayrollEmployeePayrollSetup,
} from '@/services/hrms/globalPayroll';

import { useDepartmentOptions } from '@/modules/employee';

import { GLOBAL_PAYROLL_ROUTES } from '../constants/globalPayroll.constants';
import {
  useEmployeePayrollSetupEmployees,
  useGlobalPayrollCountries,
  useGlobalPayrollLegalEntities,
  useGlobalPayrollOrganizations,
  useGlobalPayrollSalaryStructures,
  useSaveEmployeePayrollSetup,
} from '../hooks/useGlobalPayroll';
import {
  GLOBAL_PAYROLL_ALL_EMPLOYEES,
  GLOBAL_PAYROLL_EMPLOYEE_CATEGORIES,
} from '../constants/employeeCategories.constants';
import { countryFlagEmoji } from '../utils/status';

function monthStartIso(anchor = new Date()) {
  return `${anchor.getFullYear()}-${String(anchor.getMonth() + 1).padStart(2, '0')}-01`;
}

function currencyForCountry(countryCode?: string | null) {
  switch ((countryCode || '').toUpperCase()) {
    case 'AE':
      return 'AED';
    case 'GB':
      return 'GBP';
    case 'US':
      return 'USD';
    case 'SG':
      return 'SGD';
    case 'SA':
      return 'SAR';
    default:
      return 'INR';
  }
}

/** UAE operating labels for LE picker / employee company match. */
function displayLegalEntityLabel(code?: string | null, name?: string | null) {
  if (code && /^AETRAM-AE$/i.test(code)) return 'Aetram Business Solutions';
  if (name && /aetram technologies uae/i.test(name)) return 'Aetram Business Solutions';
  return (name || code || '').trim();
}

function matchLegalEntityByCompanyName(
  entities: Array<{ id: string; code: string; name: string; countryCode: string }>,
  companyName?: string | null,
) {
  const needle = (companyName || '').trim().toLowerCase();
  if (!needle) return undefined;
  return entities.find((le) => {
    const label = displayLegalEntityLabel(le.code, le.name).toLowerCase();
    return (
      label === needle ||
      le.name.toLowerCase() === needle ||
      (needle.includes('finserv') && /finserv/i.test(le.name)) ||
      (needle.includes('bullion') && /bullion/i.test(le.name)) ||
      (needle.includes('trades') && /trades/i.test(le.name)) ||
      (needle.includes('business solutions') && /^AETRAM-AE$/i.test(le.code))
    );
  });
}

const OTHER_EMPLOYEE_VALUE = '__other__';

function formatMoney(value: number | null | undefined, currencyCode?: string | null) {
  if (value == null || !Number.isFinite(value)) return '—';
  const code = (currencyCode || 'INR').toUpperCase();
  if (code === 'INR') {
    return `₹${value.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  return `${code} ${value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** Merge component overrides into the stored field values, keeping any other keys. */
function buildFieldValuesJson(existing: string | null | undefined, overrides: Record<string, number>): string {
  let base: Record<string, unknown> = {};
  if (existing?.trim()) {
    try {
      const parsed = JSON.parse(existing) as unknown;
      // Legacy shape stored the overrides map at the root; only keep real objects with componentOverrides.
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && 'componentOverrides' in parsed) {
        base = { ...(parsed as Record<string, unknown>) };
      }
    } catch {
      base = {};
    }
  }
  return JSON.stringify({ ...base, componentOverrides: overrides });
}

function parseOverrides(json?: string | null): Record<string, number> {
  if (!json?.trim()) return {};
  try {
    const parsed = JSON.parse(json) as Record<string, unknown>;
    const raw = (parsed.componentOverrides ?? parsed) as Record<string, unknown>;
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(raw)) {
      const n = Number(v);
      if (Number.isFinite(n) && n >= 0) out[k.toUpperCase()] = n;
    }
    return out;
  } catch {
    return {};
  }
}

/** Merge FieldValuesJson overrides with profile componentOverrides (Process Recovery writes both). */
function resolveSetupOverrides(initial?: {
  customFieldValuesJson?: string | null;
  componentOverrides?: Array<{
    componentCode: string;
    overrideType?: string | null;
    overrideValue?: number | null;
  }> | null;
} | null): Record<string, number> {
  const fromJson = parseOverrides(initial?.customFieldValuesJson);
  const fromTable: Record<string, number> = {};
  for (const row of initial?.componentOverrides ?? []) {
    const code = (row.componentCode || '').trim().toUpperCase();
    if (!code) continue;
    if (row.overrideType && row.overrideType.toLowerCase() !== 'amount') continue;
    const n = Number(row.overrideValue);
    if (!Number.isFinite(n) || n < 0) continue;
    fromTable[code] = n;
  }
  // Table (Process Recovery) wins for LOAN_EMI; keep other JSON overrides.
  return { ...fromJson, ...fromTable };
}

export function EmployeePayrollSetupForm({
  open,
  onOpenChange,
  mode = 'add',
  initial,
  isLoadingInitial = false,
  defaults,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode?: 'add' | 'edit';
  initial?: GlobalPayrollEmployeePayrollSetupDetail | null;
  /** True while the opener is still fetching the setup being edited. */
  isLoadingInitial?: boolean;
  defaults?: {
    organizationId?: string;
    legalEntityId?: string;
    employeeId?: string;
  };
  onSaved?: (row: GlobalPayrollEmployeePayrollSetupDetail) => void;
}) {
  const navigate = useNavigate();
  const save = useSaveEmployeePayrollSetup();
  const organizations = useGlobalPayrollOrganizations();
  const legalEntities = useGlobalPayrollLegalEntities();
  const countries = useGlobalPayrollCountries();
  const structures = useGlobalPayrollSalaryStructures();
  const departments = useDepartmentOptions();

  const isEditMode = mode === 'edit' || Boolean(initial);
  const [employeeId, setEmployeeId] = useState('');
  const [employeeName, setEmployeeName] = useState('');
  const [isOtherEmployee, setIsOtherEmployee] = useState(false);
  const [legalEntityId, setLegalEntityId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [selectedCountry, setSelectedCountry] = useState('IN');
  const [employeeCategory, setEmployeeCategory] = useState('');
  const [structureId, setStructureId] = useState('');
  const [effectiveFrom, setEffectiveFrom] = useState(monthStartIso());
  const [gross, setGross] = useState('');
  const [overrides, setOverrides] = useState<Record<string, number>>({});
  const [structureDetail, setStructureDetail] = useState<{
    currencyCode: string;
    totalEarnings: number;
    totalDeductions: number;
    netPay: number;
    earningsMatchGross: boolean;
    lines: Array<{
      code: string;
      name: string;
      componentType: string;
      amount: number;
      isManualOverride: boolean;
      note?: string | null;
    }>;
  } | null>(null);
  const [loadingStructure, setLoadingStructure] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [error, setError] = useState('');

  const employees = useEmployeePayrollSetupEmployees({
    legalEntityId: legalEntityId || defaults?.legalEntityId || undefined,
    organizationId: defaults?.organizationId || undefined,
  });

  const orgScopedLegalEntities = useMemo(() => {
    const all = legalEntities.data ?? [];
    if (!defaults?.organizationId) return all;
    return all.filter((le) => le.organizationId === defaults.organizationId);
  }, [legalEntities.data, defaults?.organizationId]);

  const countryLegalEntities = useMemo(() => {
    const code = (selectedCountry || '').toUpperCase();
    if (!code || code === 'ALL') return orgScopedLegalEntities;
    return orgScopedLegalEntities.filter((le) => le.countryCode.toUpperCase() === code);
  }, [orgScopedLegalEntities, selectedCountry]);

  useEffect(() => {
    if (!open) return;
    // Wait for edit detail so we don't flash create defaults / "Add" state.
    if (mode === 'edit' && !initial && isLoadingInitial) return;
    setError('');
    setResetConfirmOpen(false);
    const defaultLe =
      (legalEntities.data ?? []).find((le) => le.id === (initial?.legalEntityId || defaults?.legalEntityId)) ||
      null;
    if (initial) {
      setEmployeeId(initial.employeeId || '');
      setEmployeeName(initial.employeeName || '');
      setIsOtherEmployee(false);
      setLegalEntityId(initial.legalEntityId || defaults?.legalEntityId || '');
      setDepartmentId('');
      setSelectedCountry(initial.countryCode || defaultLe?.countryCode || 'IN');
      setEmployeeCategory(initial.employeeCategory || '');
      setStructureId(initial.salaryStructureId || '');
      setEffectiveFrom(initial.effectiveFrom?.slice(0, 10) || monthStartIso());
      setGross(initial.baseSalary > 0 ? String(initial.baseSalary) : '');
      setOverrides(resolveSetupOverrides(initial));
    } else {
      setEmployeeId(defaults?.employeeId || '');
      setEmployeeName('');
      setIsOtherEmployee(false);
      setLegalEntityId(defaults?.legalEntityId || '');
      setDepartmentId('');
      setSelectedCountry(defaultLe?.countryCode || 'IN');
      setEmployeeCategory('');
      setStructureId('');
      setEffectiveFrom(monthStartIso());
      setGross('');
      setOverrides({});
      setStructureDetail(null);
    }
  }, [
    open,
    initial,
    defaults?.employeeId,
    defaults?.legalEntityId,
    legalEntities.data,
    mode,
    isLoadingInitial,
  ]);

  const grossValue = Number(gross);
  const hasGross = Number.isFinite(grossValue) && grossValue > 0;

  useEffect(() => {
    if (!open || !structureId || !hasGross) {
      setStructureDetail(null);
      setPreviewError('');
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setLoadingStructure(true);
      setPreviewError('');
      globalPayrollApi
        .previewEmployeeSalary({
          salaryStructureId: structureId,
          grossSalary: grossValue,
          countryCode: selectedCountry || undefined,
          overrides: Object.keys(overrides).length > 0 ? overrides : undefined,
          employeeId:
            employeeId && employeeId !== OTHER_EMPLOYEE_VALUE ? employeeId : undefined,
        })
        .then((res) => {
          if (cancelled) return;
          setStructureDetail(res);
          if (!res?.lines?.length) {
            setPreviewError(
              'Salary structure has no component lines to preview. Check the AE structure version has published lines.',
            );
          }
        })
        .catch((err: unknown) => {
          // Keep typing usable: preview failures are soft — do not lock/block the gross field.
          if (cancelled) return;
          setStructureDetail(null);
          const message =
            err instanceof Error && err.message
              ? err.message
              : 'Unable to load salary component breakdown.';
          setPreviewError(message);
        })
        .finally(() => {
          if (!cancelled) setLoadingStructure(false);
        });
    }, 450);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, structureId, grossValue, hasGross, selectedCountry, overrides, employeeId]);

  const selectedEmployee = useMemo(
    () => (employees.data ?? []).find((e) => e.id === employeeId),
    [employees.data, employeeId],
  );
  const selectedLegalEntity = useMemo(
    () => orgScopedLegalEntities.find((le) => le.id === legalEntityId) ?? null,
    [orgScopedLegalEntities, legalEntityId],
  );
  const departmentOptions = useMemo(() => {
    const options = [...(departments.data ?? [])];
    if (
      departmentId &&
      selectedEmployee?.departmentName &&
      !options.some((d) => d.value === departmentId)
    ) {
      options.unshift({
        value: departmentId,
        label: selectedEmployee.departmentName,
      });
    }
    return options;
  }, [departments.data, departmentId, selectedEmployee?.departmentName]);

  const selectedDepartmentLabel = useMemo(() => {
    const fromOptions = departmentOptions.find((d) => d.value === departmentId)?.label;
    if (fromOptions) return fromOptions;
    return selectedEmployee?.departmentName || 'No department';
  }, [departmentOptions, departmentId, selectedEmployee?.departmentName]);

  const departmentSeedForEmployee = useRef<string>('');
  // Default department / name from the selected employee once per employee selection.
  useEffect(() => {
    if (!open) {
      departmentSeedForEmployee.current = '';
      return;
    }
    if (!employeeId || employeeId === OTHER_EMPLOYEE_VALUE) {
      if (!employeeId) {
        departmentSeedForEmployee.current = '';
        setDepartmentId('');
      }
      return;
    }
    if (departmentSeedForEmployee.current === employeeId) {
      if (!departmentId && selectedEmployee?.departmentId) {
        setDepartmentId(selectedEmployee.departmentId);
      }
      if (!employeeName && selectedEmployee?.fullName) {
        setEmployeeName(selectedEmployee.fullName);
      }
      return;
    }
    departmentSeedForEmployee.current = employeeId;
    setDepartmentId(selectedEmployee?.departmentId || '');
    if (!isOtherEmployee) {
      setEmployeeName(selectedEmployee?.fullName || initial?.employeeName || '');
    }
  }, [
    open,
    employeeId,
    selectedEmployee?.departmentId,
    selectedEmployee?.fullName,
    departmentId,
    employeeName,
    isOtherEmployee,
    initial?.employeeName,
  ]);

  // Keep Legal Entity inside the selected country peer list (e.g. UAE pack → AE LEs only).
  useEffect(() => {
    if (!open) return;
    if (countryLegalEntities.length === 0) {
      if (legalEntityId) setLegalEntityId('');
      return;
    }
    if (!legalEntityId || !countryLegalEntities.some((le) => le.id === legalEntityId)) {
      const preferred =
        countryLegalEntities.find((le) => le.id === defaults?.legalEntityId) ||
        countryLegalEntities[0];
      setLegalEntityId(preferred?.id || '');
    }
  }, [open, countryLegalEntities, legalEntityId, defaults?.legalEntityId]);
  const filteredStructures = useMemo(() => {
    const all = structures.data ?? [];
    const byCountry =
      !selectedCountry || selectedCountry === 'all'
        ? all
        : all.filter((s) => s.countryCode.toUpperCase() === selectedCountry.toUpperCase());
    const pool = byCountry.length > 0 ? byCountry : all;
    if (!employeeCategory) return pool;
    const catLower = employeeCategory.toLowerCase();
    const byCategory = pool.filter((s) => {
      const cats = s.eligibleEmployeeCategories?.length
        ? s.eligibleEmployeeCategories
        : s.employeeCategory
          ? [s.employeeCategory]
          : [];
      if (cats.length === 0) return true;
      return cats.some(
        (c) =>
          c.toLowerCase() === GLOBAL_PAYROLL_ALL_EMPLOYEES.toLowerCase() ||
          c.toLowerCase() === catLower,
      );
    });
    return byCategory.length > 0 ? byCategory : pool;
  }, [structures.data, selectedCountry, employeeCategory]);
  const selectedStructure = useMemo(
    () => (structures.data ?? []).find((s) => s.id === structureId),
    [structures.data, structureId],
  );

  const countryCode =
    selectedLegalEntity?.countryCode ||
    selectedStructure?.countryCode ||
    selectedCountry ||
    initial?.countryCode ||
    'IN';
  const currencyCode =
    structureDetail?.currencyCode ||
    selectedLegalEntity?.currencyCode ||
    currencyForCountry(countryCode);

  const lines = useMemo(
    () =>
      (structureDetail?.lines ?? []).map((l) => ({
        code: l.code,
        name: l.name,
        lineType: l.componentType,
        amount: l.amount,
        isManualOverride: l.isManualOverride,
        note: l.note ?? null,
      })),
    [structureDetail],
  );

  const totalEarnings = structureDetail?.totalEarnings ?? 0;
  const totalDeductions = structureDetail?.totalDeductions ?? 0;
  const netPay = structureDetail?.netPay ?? 0;
  const earningsMatchGross = structureDetail ? structureDetail.earningsMatchGross : true;

  const busy = loadingStructure || save.isPending || (mode === 'edit' && isLoadingInitial);
  const resolvedEmployeeId = isOtherEmployee
    ? employeeId && employeeId !== OTHER_EMPLOYEE_VALUE
      ? employeeId
      : ''
    : employeeId;
  const canSave = Boolean(
    (resolvedEmployeeId || (isOtherEmployee && employeeName.trim())) &&
      legalEntityId &&
      structureId &&
      hasGross &&
      !busy &&
      earningsMatchGross,
  );

  async function handleSave() {
    if (!canSave) return;
    setError('');
    try {
      const matchingLe =
        orgScopedLegalEntities.find((le) => le.id === legalEntityId) ||
        orgScopedLegalEntities.find((le) => le.id === (initial?.legalEntityId || defaults?.legalEntityId)) ||
        countryLegalEntities[0];

      const resolvedOrgId =
        initial?.organizationId ||
        defaults?.organizationId ||
        matchingLe?.organizationId ||
        organizations.data?.[0]?.id ||
        '';

      const resolvedLeId = matchingLe?.id || legalEntityId || '';

      if (!resolvedOrgId || !resolvedLeId) {
        setError('Select a Legal Entity for this employee salary.');
        return;
      }

      if (isOtherEmployee && !employeeName.trim()) {
        setError('Enter an employee name for Other.');
        return;
      }

      const payload: SaveGlobalPayrollEmployeePayrollSetup = {
        id: initial?.id ?? undefined,
        employeeId: resolvedEmployeeId || undefined,
        organizationId: resolvedOrgId,
        legalEntityId: resolvedLeId,
        countryCode: matchingLe?.countryCode || countryCode,
        currencyCode: matchingLe?.currencyCode || currencyCode,
        payFrequency: initial?.payFrequency || 'Monthly',
        employmentType:
          initial?.employmentType || selectedEmployee?.employmentType || 'Permanent',
        employeeCategory: employeeCategory || undefined,
        salaryStructureId: structureId,
        baseSalary: grossValue,
        effectiveFrom: effectiveFrom || monthStartIso(),
        status: 'Active',
        departmentId: departmentId || undefined,
        employeeName: isOtherEmployee ? employeeName.trim() : employeeName.trim() || undefined,
        createEmployee: isOtherEmployee && !resolvedEmployeeId,
        // Always write the current overrides (even when empty) so Reset persists.
        customFieldValuesJson: buildFieldValuesJson(initial?.customFieldValuesJson, overrides),
      };

      const saved = await save.mutateAsync(payload);
      toast.success(isEditMode ? 'Employee salary updated' : 'Employee salary added');
      onSaved?.(saved);
      onOpenChange(false);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="right"
          className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-xl"
          overlayClassName="backdrop-blur-none"
        >
          <div className="relative flex min-h-0 flex-1 flex-col">
            <SheetHeader className="border-b px-6 py-4">
              <SheetTitle>
                {isEditMode ? 'Edit Employee Salary' : 'Add Employee Salary'}
              </SheetTitle>
              <p className="text-sm text-muted-foreground">
                {isEditMode
                  ? 'Update salary details for the selected employee.'
                  : 'Add salary details for an employee.'}
              </p>
            </SheetHeader>

            {busy ? (
              <div
                role="status"
                aria-live="polite"
                className="mx-6 mt-3 flex items-center gap-3 rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm text-foreground"
              >
                <Loader2 className="size-5 shrink-0 animate-spin text-primary" aria-hidden />
                <div>
                  <p className="font-semibold">
                    {save.isPending
                      ? 'Saving salary…'
                      : mode === 'edit' && isLoadingInitial
                        ? 'Loading employee salary…'
                        : 'Loading structure components…'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Please wait — fetching latest amounts.
                  </p>
                </div>
              </div>
            ) : null}

            <div className="grid gap-4 px-6 py-4">
              {!initial ? (
                <Field label="Employee">
                  <Select
                    value={isOtherEmployee ? OTHER_EMPLOYEE_VALUE : employeeId || undefined}
                    disabled={mode === 'edit' && isLoadingInitial}
                    onValueChange={(v) => {
                      setError('');
                      if (v === OTHER_EMPLOYEE_VALUE) {
                        setIsOtherEmployee(true);
                        // Keep prior employee id (if any) so Other can rename an existing row;
                        // clear only when starting fresh.
                        if (!employeeId || employeeId === OTHER_EMPLOYEE_VALUE) {
                          setEmployeeId('');
                        }
                        setEmployeeName((prev) => prev || selectedEmployee?.fullName || '');
                        return;
                      }
                      setIsOtherEmployee(false);
                      setEmployeeId(v);
                      const emp = (employees.data ?? []).find((row) => row.id === v);
                      setDepartmentId(emp?.departmentId || '');
                      setEmployeeName(emp?.fullName || '');
                      const matched = matchLegalEntityByCompanyName(
                        countryLegalEntities.length > 0
                          ? countryLegalEntities
                          : orgScopedLegalEntities,
                        emp?.companyName,
                      );
                      if (matched) {
                        setLegalEntityId(matched.id);
                        setSelectedCountry(matched.countryCode);
                        setStructureId('');
                        setOverrides({});
                      }
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select employee" />
                    </SelectTrigger>
                    <SelectContent>
                      {(employees.data ?? []).map((emp) => (
                        <SelectItem key={emp.id} value={emp.id}>
                          {emp.employeeCode} · {emp.fullName}
                          {emp.companyName ? ` · ${emp.companyName}` : ''}
                        </SelectItem>
                      ))}
                      <SelectItem value={OTHER_EMPLOYEE_VALUE}>Other</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              ) : null}

              {employeeId || isOtherEmployee ? (
                <div className="rounded-xl border bg-muted/30 px-4 py-3">
                  <p className="font-semibold text-foreground">
                    {isOtherEmployee
                      ? employeeName.trim() || 'Other employee'
                      : initial?.employeeName || selectedEmployee?.fullName || '—'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {isOtherEmployee && !resolvedEmployeeId
                      ? 'New · typed name'
                      : initial?.employeeCode || selectedEmployee?.employeeCode || '—'}{' '}
                    · {selectedDepartmentLabel}
                    {selectedEmployee?.companyName ? ` · ${selectedEmployee.companyName}` : ''}
                  </p>
                </div>
              ) : null}

              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Department">
                  <Select
                    value={departmentId || undefined}
                    disabled={(!employeeId && !isOtherEmployee) || busy}
                    onValueChange={(v) => {
                      setDepartmentId(v);
                      setError('');
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select department" />
                    </SelectTrigger>
                    <SelectContent>
                      {departmentOptions.map((dept) => (
                        <SelectItem key={dept.value} value={dept.value}>
                          {dept.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Employee ID">
                  <Input
                    value={
                      isOtherEmployee && !resolvedEmployeeId
                        ? 'Auto on save'
                        : initial?.employeeCode || selectedEmployee?.employeeCode || ''
                    }
                    disabled
                  />
                </Field>
                <Field label="Employee Name">
                  <Input
                    value={
                      isOtherEmployee || isEditMode
                        ? employeeName
                        : employeeName || initial?.employeeName || selectedEmployee?.fullName || ''
                    }
                    disabled={!(isOtherEmployee || isEditMode) || busy}
                    placeholder={
                      isOtherEmployee || isEditMode ? 'Type employee name' : undefined
                    }
                    onChange={(e) => {
                      setEmployeeName(e.target.value);
                      setError('');
                    }}
                  />
                </Field>
              </div>

              <Field label="Country">
                <Select
                  value={selectedCountry}
                  disabled={!employeeId || busy}
                  onValueChange={(v) => {
                    setSelectedCountry(v);
                    setStructureId('');
                    setOverrides({});
                    const peers = orgScopedLegalEntities.filter(
                      (le) => le.countryCode.toUpperCase() === v.toUpperCase(),
                    );
                    const keep =
                      peers.find((le) => le.id === legalEntityId) ||
                      peers.find((le) => le.id === defaults?.legalEntityId) ||
                      peers[0];
                    setLegalEntityId(keep?.id || '');
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select country" />
                  </SelectTrigger>
                  <SelectContent>
                    {(countries.data && countries.data.length > 0
                      ? countries.data
                      : [
                          { code: 'IN', name: 'India' },
                          { code: 'AE', name: 'United Arab Emirates' },
                        ]
                    ).map((c) => (
                      <SelectItem key={c.code} value={c.code}>
                        {countryFlagEmoji(c.code)} {c.name} ({c.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field label="Legal Entity">
                <Select
                  value={legalEntityId || undefined}
                  disabled={!employeeId || busy || countryLegalEntities.length === 0}
                  onValueChange={(v) => {
                    setLegalEntityId(v);
                    const le = orgScopedLegalEntities.find((row) => row.id === v);
                    if (le) {
                      setSelectedCountry(le.countryCode);
                      setStructureId('');
                      setOverrides({});
                    }
                    setError('');
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select legal entity" />
                  </SelectTrigger>
                  <SelectContent>
                    {countryLegalEntities.map((le) => (
                      <SelectItem key={le.id} value={le.id}>
                        {countryFlagEmoji(le.countryCode)}{' '}
                        {displayLegalEntityLabel(le.code, le.name)}
                        {le.code ? ` (${le.code})` : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {employeeId && countryLegalEntities.length === 0 ? (
                  <p className="mt-1 text-xs text-amber-600 dark:text-amber-300">
                    No legal entities for {selectedCountry}. Configure them in Company &amp; Country
                    Setup.
                  </p>
                ) : null}
              </Field>

              <Field label="Employee category">
                <Select
                  value={employeeCategory || undefined}
                  disabled={!employeeId || busy}
                  onValueChange={(v) => {
                    setEmployeeCategory(v);
                    setStructureId('');
                    setOverrides({});
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select employee category" />
                  </SelectTrigger>
                  <SelectContent>
                    {GLOBAL_PAYROLL_EMPLOYEE_CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field label="Salary structure">
                <div className="flex items-center gap-2">
                  <Select
                    value={structureId || undefined}
                    disabled={!employeeId || busy}
                    onValueChange={(v) => {
                      setStructureId(v);
                      setOverrides({});
                    }}
                  >
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="Select structure" />
                    </SelectTrigger>
                    <SelectContent>
                      {filteredStructures.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {countryFlagEmoji(s.countryCode)} {s.code} · {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="link"
                    className="px-0"
                    disabled={!structureId}
                    onClick={() => {
                      onOpenChange(false);
                      navigate(
                        `${GLOBAL_PAYROLL_ROUTES.payrollSetup}?module=salary-structures`,
                      );
                    }}
                  >
                    View Structure Details
                  </Button>
                </div>
              </Field>

              <Field label="Effective from">
                <Input
                  type="date"
                  value={effectiveFrom}
                  disabled={!employeeId}
                  onChange={(e) => setEffectiveFrom(e.target.value)}
                />
              </Field>

              <div className="flex gap-2 rounded-xl border border-sky-200/60 bg-sky-500/10 px-3 py-2 text-sm text-sky-900 dark:text-sky-200">
                <Info className="mt-0.5 size-4 shrink-0" />
                <p>
                  Components shown below are based on the selected structure. Enter the actual
                  amount for this employee. Gross salary is not auto-filled and can be different
                  for each employee.
                </p>
              </div>

              <div className="flex items-end justify-between gap-3">
                <div className="flex-1">
                  <Field label={`Gross salary (${currencyCode})`}>
                    <Input
                      type="text"
                      inputMode="decimal"
                      value={gross}
                      disabled={!structureId || save.isPending}
                      placeholder="Enter gross salary"
                      onChange={(e) => {
                        const next = e.target.value.replace(/[^\d.]/g, '');
                        const parts = next.split('.');
                        const normalized =
                          parts.length <= 1
                            ? next
                            : `${parts[0]}.${parts.slice(1).join('').slice(0, 2)}`;
                        setGross(normalized);
                        setError('');
                        // Adjusted amounts belong to the previous gross; recalculate every
                        // component from the structure formulas for the new gross.
                        if (normalized !== gross && Object.keys(overrides).length > 0) {
                          setOverrides({});
                          toast.info('Adjusted amounts were cleared and recalculated for the new gross salary.');
                        }
                      }}
                    />
                  </Field>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  disabled={!structureId || Object.keys(overrides).length === 0}
                  onClick={() => setResetConfirmOpen(true)}
                >
                  Reset
                </Button>
              </div>

              {error ? <p className="text-sm text-destructive">{error}</p> : null}

              <div className="overflow-hidden rounded-xl border">
                <div className="border-b px-3 py-2 text-sm font-medium">
                  Salary Components
                </div>
                <table className="w-full text-sm">
                  <thead className="bg-muted/40 text-left text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 font-medium">Component</th>
                      <th className="px-3 py-2 font-medium">Type</th>
                      <th className="px-3 py-2 font-medium">Amount ({currencyCode})</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lines.length === 0 ? (
                      <tr>
                        <td
                          colSpan={3}
                          className="px-3 py-6 text-center text-muted-foreground"
                        >
                          {loadingStructure
                            ? 'Loading salary components…'
                            : previewError
                              ? previewError
                              : !structureId || !hasGross
                                ? 'Select a structure and enter a gross salary.'
                                : 'No salary components returned for this structure.'}
                        </td>
                      </tr>
                    ) : (
                      lines.map((line) => (
                        <tr key={line.code} className="border-t">
                          <td className="px-3 py-2">
                            <div className="flex items-center gap-1.5">
                              <span>{line.name}</span>
                              {line.note ? (
                                <span
                                  title={line.note}
                                  aria-label={`How ${line.name} is calculated`}
                                  className="cursor-help text-muted-foreground"
                                >
                                  <Info className="size-3.5" />
                                </span>
                              ) : null}
                            </div>
                            {line.isManualOverride ? (
                              <div className="text-xs text-amber-600 dark:text-amber-400">
                                Adjusted
                              </div>
                            ) : null}
                          </td>
                          <td className="px-3 py-2">
                            <span
                              className={`rounded-full border px-2 py-0.5 text-xs font-medium ${
                                line.lineType.toLowerCase() === 'deduction'
                                  ? 'border-destructive/30 bg-destructive/10 text-destructive'
                                  : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                              }`}
                            >
                              {line.lineType}
                            </span>
                          </td>
                          <td className="px-3 py-2">
                            <Input
                              type="number"
                              min={0}
                              step="0.01"
                              className="h-8 w-32 text-right tabular-nums"
                              value={String(line.amount)}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                if (!Number.isFinite(val) || val < 0) return;
                                setOverrides((prev) => ({ ...prev, [line.code]: val }));
                              }}
                            />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="grid gap-2 rounded-xl bg-muted/40 p-3 text-sm">
                <TotalRow
                  label="Gross salary"
                  hint="Total of earning components"
                  value={formatMoney(hasGross ? totalEarnings || grossValue : null, currencyCode)}
                />
                <TotalRow
                  label="Total deductions"
                  value={formatMoney(hasGross ? totalDeductions : null, currencyCode)}
                />
                <TotalRow
                  label="Net payable salary"
                  value={formatMoney(hasGross ? netPay || grossValue : null, currencyCode)}
                  strong
                />
              </div>

              {hasGross && structureId && lines.length > 0 && !earningsMatchGross ? (
                <div className="space-y-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                  <p>
                    Earnings are {formatMoney(totalEarnings, currencyCode)} (
                    {totalEarnings > grossValue ? '+' : '-'}
                    {formatMoney(Math.abs(totalEarnings - grossValue), currencyCode)}{' '}
                    {totalEarnings > grossValue ? 'above' : 'below'} gross salary of{' '}
                    {formatMoney(grossValue, currencyCode)}).
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setGross(String(Math.round(totalEarnings * 100) / 100))}
                    >
                      Update Gross to {formatMoney(totalEarnings, currencyCode)}
                    </Button>
                    {Object.keys(overrides).length > 0 ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setOverrides({})}
                      >
                        Reset adjusted amounts
                      </Button>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>

            <SheetFooter className="mt-auto flex-row justify-end border-t px-6 py-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={!canSave}
                onClick={() => void handleSave()}
              >
                {save.isPending ? (
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                    Saving…
                  </span>
                ) : (
                  'Save'
                )}
              </Button>
            </SheetFooter>
          </div>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={resetConfirmOpen}
        onOpenChange={setResetConfirmOpen}
        title="Reset salary components?"
        description="Are you sure you want to reset the salary component amounts for this employee? Gross salary will stay the same; only the adjusted component amounts will be recalculated from the selected structure."
        confirmLabel="Reset"
        cancelLabel="Cancel"
        onConfirm={() => {
          setOverrides({});
          setResetConfirmOpen(false);
        }}
      />
    </>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

function TotalRow({
  label,
  hint,
  value,
  strong = false,
}: {
  label: string;
  hint?: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className={`flex items-center justify-between ${strong ? 'font-semibold' : ''}`}>
      <div>
        <span>{label}</span>
        {hint ? <span className="ml-2 text-xs text-muted-foreground">{hint}</span> : null}
      </div>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}
