import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Check, ChevronDown, Copy, Eye, Info, Layers, Link2, Pencil, Plus, Search, Trash2, Users, X } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';

import { MetricCard } from '@/components/common/MetricCard';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  payrollSetupApi,
  payrollSetupKeys,
  type EmployeeSetup,
  type EmployeeSetupPerson,
  type EmployeeSetupStructure,
  type SaveEmployeeSalary,
  type SaveMapping,
  type SaveStructure,
} from '@/services/hrms/payrollSetup';
import { notify } from '@/services/notification/toast.service';

import { PayrollOpsShell } from '../components/PayrollOpsShell';
import { EmployeeSalarySheet, type SalarySheetRequest } from './EmployeeSalarySheet';
import { usePayrollAccess, usePayrollSetupLookups } from '../hooks/usePayrollOps';
import { money, monthStartIso } from '../utils/format';

const PAGE_SIZE = 10;

type StructureForm = SaveStructure & { id?: string; mode: 'create' | 'edit' | 'view' | 'copy' };
type MappingForm = SaveMapping & { id?: string; mode: 'create' | 'edit' | 'view' };

function blankStructure(): StructureForm {
  return {
    mode: 'create',
    code: '',
    name: '',
    currencyCode: '',
    grossSalary: 0,
    effectiveFrom: monthStartIso(),
    effectiveTo: null,
    isActive: true,
    componentIds: [],
    departmentId: null,
    setDepartment: true,
  };
}

function blankMapping(): MappingForm {
  return {
    mode: 'create',
    employeeId: '',
    salaryStructureId: '',
    basicSalary: 0,
    effectiveDate: monthStartIso(),
    revisionNotes: '',
    isActive: true,
  };
}

function parseSetupTab(value: string | null) {
  if (value === 'salaries' || value === 'mapping' || value === 'structures') return value;
  return 'structures';
}

function parseSalaryFilter(value: string | null) {
  if (value === 'configured') return 'active';
  if (value === 'missing') return 'none';
  return 'all';
}

export default function EmployeeSetupPage() {
  const access = usePayrollAccess();
  const canWrite = Boolean(access.data?.canCreate || access.data?.canProcess);
  const showAmounts = access.data?.canViewAmounts !== false;
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const desk = useQuery({ queryKey: payrollSetupKeys.employeeSetup, queryFn: payrollSetupApi.employeeSetup });
  const lookups = usePayrollSetupLookups();
  const tab = parseSetupTab(params.get('tab'));
  const salaryFilter = parseSalaryFilter(params.get('salary'));
  const setTab = (next: string) => {
    const nextParams = new URLSearchParams(params);
    nextParams.set('tab', next);
    if (next !== 'salaries') nextParams.delete('salary');
    setParams(nextParams, { replace: true });
  };
  const [structureForm, setStructureForm] = useState<StructureForm | null>(null);
  const [mappingForm, setMappingForm] = useState<MappingForm | null>(null);
  const [salarySheet, setSalarySheet] = useState<SalarySheetRequest | null>(null);
  const [retire, setRetire] = useState<EmployeeSetupStructure | null>(null);

  const saveStructure = useMutation({
    mutationFn: (body: StructureForm) => {
      const { id, mode: _mode, ...dto } = body;
      return id ? payrollSetupApi.updateStructure(id, dto) : payrollSetupApi.createStructure(dto);
    },
    onSuccess: async () => {
      notify.success('Salary structure saved');
      setStructureForm(null);
      setRetire(null);
      await queryClient.invalidateQueries({ queryKey: payrollSetupKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not save structure'),
  });
  const saveMapping = useMutation({
    mutationFn: (body: MappingForm) => {
      const { id, mode: _mode, ...dto } = body;
      return id ? payrollSetupApi.updateMapping(id, dto) : payrollSetupApi.createMapping(dto);
    },
    onSuccess: async () => {
      notify.success('Salary mapping saved');
      setMappingForm(null);
      await queryClient.invalidateQueries({ queryKey: payrollSetupKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not save mapping'),
  });
  const saveSalary = useMutation({
    mutationFn: (body: SaveEmployeeSalary) => payrollSetupApi.saveEmployeeSalary(body),
    onSuccess: async (saved, body) => {
      const structure = structures.find((row) => row.id === body.salaryStructureId);
      queryClient.setQueryData<EmployeeSetup>(payrollSetupKeys.employeeSetup, (current) => {
        if (!current) return current;
        let gainedSalary = false;
        const nextPeople = current.people.map((person) => {
          if (person.employeeId !== body.employeeId) return person;
          const hadSalary = Boolean(person.salaryId) || (person.grossSalary != null && person.grossSalary > 0);
          if (!hadSalary) gainedSalary = true;
          return {
            ...person,
            salaryId: saved.salaryId ?? person.salaryId,
            structureId: body.salaryStructureId,
            structureCode: structure?.code ?? person.structureCode,
            structureName: structure?.name ?? person.structureName,
            grossSalary: body.grossSalary,
            mapped: true,
            salaryStatus: person.salaryStatus && person.salaryStatus !== 'None' ? person.salaryStatus : 'Active',
          };
        });
        return {
          ...current,
          people: nextPeople,
          withSalaryCount: gainedSalary ? current.withSalaryCount + 1 : current.withSalaryCount,
          mappedCount: nextPeople.filter((row) => row.mapped).length,
        };
      });
      notify.success('Employee salary saved');
      setSalarySheet(null);
      await queryClient.refetchQueries({ queryKey: payrollSetupKeys.employeeSetup });
      await queryClient.invalidateQueries({ queryKey: payrollSetupKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not save salary'),
  });

  const structures = desk.data?.structures ?? [];
  const people = desk.data?.people ?? [];
  const employees = desk.data?.employeeCount ?? 0;
  const mapped = desk.data?.mappedCount ?? 0;
  const withSalary = desk.data?.withSalaryCount ?? 0;
  const coverage = employees === 0 ? 0 : Math.round((mapped / employees) * 1000) / 10;

  return (
    <PayrollOpsShell
      title="Employee Setup"
      description="Create salary structures, manage employee salaries and map employees to structures."
    >
      <Tabs value={tab} onValueChange={setTab} className="gap-4">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {tab === 'structures' ? (
            <>
              <Kpi tone="blue" icon={<Layers className="size-5" />} label="Salary Structures" hint="Total structures" value={structures.length} onClick={() => setTab('structures')} />
              <Kpi tone="green" icon={<Users className="size-5" />} label="Employees" hint="Active employees" value={employees} onClick={() => setTab('salaries')} />
              <Kpi tone="amber" icon={<Link2 className="size-5" />} label="Mapped Employees" hint={`Out of ${employees}`} value={mapped} onClick={() => setTab('mapping')} />
              <Kpi tone="rose" icon={<AlertTriangle className="size-5" />} label="Not Mapped" hint="Employees" value={Math.max(0, employees - mapped)} onClick={() => setTab('mapping')} />
            </>
          ) : null}
          {tab === 'salaries' ? (
            <>
              <Kpi tone="blue" icon={<Users className="size-5" />} label="Total Employees" hint="Active employees" value={employees} onClick={() => {
                const next = new URLSearchParams(params);
                next.set('tab', 'salaries');
                next.delete('salary');
                setParams(next, { replace: true });
              }} />
              <Kpi tone="green" icon={<Users className="size-5" />} label="With Salary" hint="Active salary" value={withSalary} onClick={() => {
                const next = new URLSearchParams(params);
                next.set('tab', 'salaries');
                next.set('salary', 'configured');
                setParams(next, { replace: true });
              }} />
              <Kpi tone="rose" icon={<AlertTriangle className="size-5" />} label="Without Salary" hint="Needs a salary" value={Math.max(0, employees - withSalary)} onClick={() => {
                const next = new URLSearchParams(params);
                next.set('tab', 'salaries');
                next.set('salary', 'missing');
                setParams(next, { replace: true });
              }} />
            </>
          ) : null}
          {tab === 'mapping' ? (
            <>
              <Kpi tone="blue" icon={<Users className="size-5" />} label="Total Employees" hint="Active employees" value={employees} onClick={() => setTab('mapping')} />
              <Kpi tone="green" icon={<Link2 className="size-5" />} label="Mapped" hint="On a structure" value={mapped} onClick={() => setTab('mapping')} />
              <Kpi tone="rose" icon={<AlertTriangle className="size-5" />} label="Not Mapped" hint="Needs a structure" value={Math.max(0, employees - mapped)} onClick={() => setTab('mapping')} />
              <Kpi tone="sky" icon={<Layers className="size-5" />} label="Mapping Coverage" hint="Mapped employees" value={`${coverage}%`} onClick={() => setTab('mapping')} />
            </>
          ) : null}
        </div>

        <TabsList variant="soft">
          <TabsTrigger value="structures">Salary Structures</TabsTrigger>
          <TabsTrigger value="salaries">Employee Salaries</TabsTrigger>
          <TabsTrigger value="mapping">Salary Mapping</TabsTrigger>
        </TabsList>

        {desk.isLoading ? <LoadingState /> : null}
        {desk.isError ? <EmptyState title="Could not load employee setup" description={getErrorMessage(desk.error)} /> : null}

        {desk.data ? (
          <>
            <TabsContent value="structures">
              <StructureTab
                rows={structures}
                departments={lookups.data?.departments ?? []}
                canWrite={canWrite}
                onCreate={() => setStructureForm({ ...blankStructure(), currencyCode: lookups.data?.companyCurrency || '' })}
                onView={(row) => setStructureForm(structureToForm(row, 'view'))}
                onEdit={(row) => setStructureForm(structureToForm(row, 'edit'))}
                onCopy={(row) => setStructureForm({ ...structureToForm(row, 'copy'), id: undefined, code: `${row.code}-COPY`.slice(0, 50), name: `Copy of ${row.name}` })}
                onRetire={setRetire}
              />
            </TabsContent>
            <TabsContent value="salaries">
              <PeopleTab
                kind="salaries"
                rows={people}
                structures={structures}
                departments={lookups.data?.departments ?? []}
                showAmounts={showAmounts}
                canWrite={canWrite}
                actionLabel="Add Salary"
                initialStatus={salaryFilter}
                onCreate={() => setSalarySheet({ mode: 'create', employeeId: '' })}
                onOpen={(row, mode) => setSalarySheet({ mode, employeeId: row.employeeId })}
              />
            </TabsContent>
            <TabsContent value="mapping">
              <PeopleTab
                kind="mapping"
                rows={people}
                structures={structures}
                departments={lookups.data?.departments ?? []}
                showAmounts={showAmounts}
                canWrite={canWrite}
                actionLabel="Map Employee"
                onCreate={() => setMappingForm(blankMapping())}
                onOpen={(row, mode) => setMappingForm(personToMapping(row, mode))}
              />
            </TabsContent>
          </>
        ) : null}
      </Tabs>

      <StructureSheet
        form={structureForm}
        pending={saveStructure.isPending}
        departments={lookups.data?.departments ?? []}
        components={lookups.data?.components ?? []}
        onChange={setStructureForm}
        onClose={() => setStructureForm(null)}
        onSave={(form) => saveStructure.mutate(form)}
      />
      <EmployeeSalarySheet
        request={salarySheet}
        people={people}
        structures={structures}
        showAmounts={showAmounts}
        canWrite={canWrite}
        pending={saveSalary.isPending}
        onClose={() => setSalarySheet(null)}
        onSave={(body) => saveSalary.mutate(body)}
        onViewStructure={(structureId) => {
          const row = structures.find((item) => item.id === structureId);
          if (row) setStructureForm(structureToForm(row, 'view'));
        }}
      />
      <MappingSheet
        form={mappingForm}
        pending={saveMapping.isPending}
        people={people}
        structures={structures}
        showAmounts={showAmounts}
        onChange={setMappingForm}
        onClose={() => setMappingForm(null)}
        onSave={(form) => saveMapping.mutate(form)}
      />
      <Sheet open={retire != null} onOpenChange={(open) => !open && setRetire(null)}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Deactivate {retire?.code}</SheetTitle>
          </SheetHeader>
          <SheetBody>
            <p className="text-sm text-muted-foreground">Employees already mapped keep their current salary. New mapping cannot use an inactive structure.</p>
          </SheetBody>
          <SheetFooter className="flex-row justify-end">
            <Button type="button" variant="outline" onClick={() => setRetire(null)}>Cancel</Button>
            <Button
              type="button"
              variant="destructive"
              disabled={saveStructure.isPending || !retire}
              onClick={() => retire && saveStructure.mutate({ ...structureToForm(retire, 'edit'), isActive: false })}
            >
              Deactivate
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </PayrollOpsShell>
  );
}

function structureToForm(row: EmployeeSetupStructure, mode: StructureForm['mode']): StructureForm {
  return {
    mode,
    id: row.id,
    code: row.code,
    name: row.name,
    currencyCode: '',
    grossSalary: row.grossSalary ?? 0,
    effectiveFrom: row.effectiveFrom.slice(0, 10),
    effectiveTo: null,
    isActive: row.isActive,
    componentIds: row.componentIds,
    departmentId: row.departmentId ?? null,
    setDepartment: true,
  };
}

function personToMapping(row: EmployeeSetupPerson, mode: MappingForm['mode']): MappingForm {
  return {
    mode,
    id: mode === 'create' ? undefined : row.salaryId ?? undefined,
    employeeId: row.employeeId,
    salaryStructureId: row.structureId ?? '',
    basicSalary: row.basicSalary ?? 0,
    effectiveDate: monthStartIso(),
    revisionNotes: '',
    isActive: true,
  };
}

function StructureTab({
  rows,
  departments,
  canWrite,
  onCreate,
  onView,
  onEdit,
  onCopy,
  onRetire,
}: {
  rows: EmployeeSetupStructure[];
  departments: { id: string; name: string }[];
  canWrite: boolean;
  onCreate: () => void;
  onView: (row: EmployeeSetupStructure) => void;
  onEdit: (row: EmployeeSetupStructure) => void;
  onCopy: (row: EmployeeSetupStructure) => void;
  onRetire: (row: EmployeeSetupStructure) => void;
}) {
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('all');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const filtered = useMemo(() => rows.filter((row) => {
    const term = search.trim().toLowerCase();
    const matchesTerm = !term || row.code.toLowerCase().includes(term) || row.name.toLowerCase().includes(term);
    const matchesDepartment = department === 'all' || row.departmentId === department;
    const matchesStatus = status === 'all' || (status === 'active' ? row.isActive : !row.isActive);
    return matchesTerm && matchesDepartment && matchesStatus;
  }), [rows, search, department, status]);
  const visible = pageOf(filtered, page);

  return (
    <section className="rounded-2xl border bg-card">
      <PanelHeader
        title="Salary Structures"
        body="Define salary structures with components for employee groups."
        action={canWrite ? <Button type="button" onClick={onCreate}><Plus /> Create Structure</Button> : null}
      />
      <Filters
        search={search}
        placeholder="Search structures..."
        onSearch={(value) => { setSearch(value); setPage(1); }}
      >
        <FilterSelect value={department} onChange={(value) => { setDepartment(value); setPage(1); }} allLabel="All Departments" options={departments} />
        <FilterSelect value={status} onChange={(value) => { setStatus(value); setPage(1); }} allLabel="All Status" options={[{ id: 'active', name: 'Active' }, { id: 'inactive', name: 'Inactive' }]} />
      </Filters>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-sm">
          <thead className="border-y bg-muted/40 text-left text-muted-foreground">
            <tr>
              {['#', 'Code', 'Structure Name', 'Department', 'Components', 'Employees', 'Status', 'Actions'].map((heading) => (
                <th key={heading} className="px-3 py-2 font-medium">{heading}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.rows.map((row, index) => (
              <tr key={row.id} className="border-b last:border-0">
                <td className="px-3 py-3">{visible.start + index}</td>
                <td className="px-3 py-3 font-medium">{row.code}</td>
                <td className="px-3 py-3">{row.name}</td>
                <td className="px-3 py-3">{row.departmentName || 'All Departments'}</td>
                <td className="px-3 py-3"><ComponentPills names={row.componentNames} title={row.name} /></td>
                <td className="px-3 py-3">{row.employeeCount}</td>
                <td className="px-3 py-3"><StatusPill active={row.isActive} activeLabel="Active" inactiveLabel="Inactive" /></td>
                <td className="px-3 py-3">
                  <div className="flex gap-1">
                    <IconButton label={`View ${row.code}`} onClick={() => onView(row)}><Eye className="size-4" /></IconButton>
                    <IconButton label={`Edit ${row.code}`} disabled={!canWrite} onClick={() => onEdit(row)}><Pencil className="size-4" /></IconButton>
                    <IconButton label={`Copy ${row.code}`} disabled={!canWrite} onClick={() => onCopy(row)}><Copy className="size-4" /></IconButton>
                    <IconButton label={`Deactivate ${row.code}`} disabled={!canWrite || !row.isActive} onClick={() => onRetire(row)}><Trash2 className="size-4" /></IconButton>
                  </div>
                </td>
              </tr>
            ))}
            {visible.rows.length === 0 && (
              <tr><td colSpan={8} className="px-3 py-8 text-center text-muted-foreground">No salary structures match these filters.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <Pager page={visible.page} pages={visible.pages} total={filtered.length} noun="structures" onPage={setPage} />
    </section>
  );
}

function PeopleTab({
  kind,
  rows,
  structures,
  departments,
  showAmounts,
  canWrite,
  actionLabel,
  initialStatus = 'all',
  onCreate,
  onOpen,
}: {
  kind: 'salaries' | 'mapping';
  rows: EmployeeSetupPerson[];
  structures: EmployeeSetupStructure[];
  departments: { id: string; name: string }[];
  showAmounts: boolean;
  canWrite: boolean;
  actionLabel: string;
  initialStatus?: string;
  onCreate: () => void;
  onOpen: (row: EmployeeSetupPerson, mode: MappingForm['mode']) => void;
}) {
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('all');
  const [structure, setStructure] = useState('all');
  const [status, setStatus] = useState(initialStatus);
  const [page, setPage] = useState(1);
  useEffect(() => {
    setStatus(initialStatus);
    setPage(1);
  }, [initialStatus]);
  const showCompany = rows.some((row) => Boolean(row.companyName));
  const companies = useMemo(() => {
    const map = new Map<string, string>();
    for (const row of rows) {
      if (row.companyId && row.companyName) map.set(row.companyId, row.companyName);
    }
    return [...map.entries()].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [rows]);
  const [company, setCompany] = useState('all');
  const filtered = useMemo(() => rows.filter((row) => {
    const term = search.trim().toLowerCase();
    const matchesTerm = !term
      || row.employeeCode.toLowerCase().includes(term)
      || row.employeeName.toLowerCase().includes(term)
      || (row.companyName ?? '').toLowerCase().includes(term)
      || (row.departmentName ?? '').toLowerCase().includes(term);
    const matchesCompany = company === 'all' || row.companyId === company;
    const matchesDepartment = department === 'all' || row.departmentId === department
      || (department !== 'all' && (row.departmentName ?? '').toLowerCase() === (departments.find((item) => item.id === department)?.name ?? '').toLowerCase());
    const matchesStructure = structure === 'all' || row.structureId === structure;
    const matchesStatus = status === 'all'
      || (kind === 'mapping'
        ? (status === 'mapped' ? row.mapped : !row.mapped)
        : (status === 'active' ? row.salaryStatus === 'Active' : row.salaryStatus !== 'Active'));
    return matchesTerm && matchesCompany && matchesDepartment && matchesStructure && matchesStatus;
  }), [rows, search, company, department, structure, status, kind, departments]);
  const visible = pageOf(filtered, page);
  const colSpan = kind === 'salaries' ? (showCompany ? 9 : 8) : (showCompany ? 8 : 7);

  return (
    <section className="rounded-2xl border bg-card">
      <PanelHeader
        title={kind === 'salaries' ? 'Employee Salaries' : 'Salary Mapping'}
        body={kind === 'salaries' ? 'Set and manage individual employee salary details. Gross salary is specific to each employee.' : 'Map employees to salary structures for payroll processing.'}
        action={canWrite ? <Button type="button" onClick={onCreate}><Plus /> {actionLabel}</Button> : null}
      />
      <Filters
        search={search}
        placeholder={kind === 'salaries' ? 'Search by employee name, ID, company or department...' : 'Search by employee name, mappings...'}
        onSearch={(value) => { setSearch(value); setPage(1); }}
      >
        {showCompany ? (
          <FilterSelect value={company} onChange={(value) => { setCompany(value); setPage(1); }} allLabel="All Companies" options={companies} />
        ) : null}
        <FilterSelect value={department} onChange={(value) => { setDepartment(value); setPage(1); }} allLabel="All Departments" options={departments} />
        <FilterSelect value={structure} onChange={(value) => { setStructure(value); setPage(1); }} allLabel="All Structures" options={structures.map((row) => ({ id: row.id, name: row.code }))} />
        <FilterSelect
          value={status}
          onChange={(value) => { setStatus(value); setPage(1); }}
          allLabel="All Status"
          options={kind === 'mapping'
            ? [{ id: 'mapped', name: 'Mapped' }, { id: 'unmapped', name: 'Not Mapped' }]
            : [{ id: 'active', name: 'Active' }, { id: 'none', name: 'No salary' }]}
        />
      </Filters>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-sm">
          <thead className="border-y bg-muted/40 text-left text-muted-foreground">
            <tr>
              {(kind === 'salaries'
                ? ['#', 'Employee ID', 'Employee Name', ...(showCompany ? ['Company'] : []), 'Department', 'Salary Structure', 'Gross Salary', 'Status', 'Actions']
                : ['#', 'Employee ID', 'Employee Name', ...(showCompany ? ['Company'] : []), 'Department', 'Salary Structure', 'Status', 'Actions']).map((heading) => (
                <th key={heading} className="px-3 py-2 font-medium">{heading}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.rows.map((row, index) => (
              <tr key={row.employeeId} className="border-b last:border-0">
                <td className="px-3 py-3">{visible.start + index}</td>
                <td className="px-3 py-3 font-medium">{row.employeeCode}</td>
                <td className="px-3 py-3">{row.employeeName}</td>
                {showCompany ? <td className="px-3 py-3">{row.companyName || '—'}</td> : null}
                <td className="px-3 py-3">{row.departmentName || '—'}</td>
                <td className="px-3 py-3">{row.structureCode || '—'}</td>
                {kind === 'salaries' ? <td className="px-3 py-3">{money(row.grossSalary, showAmounts)}</td> : null}
                <td className="px-3 py-3">
                  {kind === 'mapping'
                    ? <StatusPill active={row.mapped} activeLabel="Mapped" inactiveLabel="Not Mapped" />
                    : <StatusPill active={row.salaryStatus === 'Active'} activeLabel="Active" inactiveLabel={row.salaryStatus === 'None' ? 'No salary' : row.salaryStatus} />}
                </td>
                <td className="px-3 py-3">
                  <div className="flex gap-1">
                    <IconButton label={`View ${row.employeeCode}`} onClick={() => onOpen(row, 'view')}><Eye className="size-4" /></IconButton>
                    <IconButton label={`Edit ${row.employeeCode}`} disabled={!canWrite} onClick={() => onOpen(row, row.salaryId ? 'edit' : 'create')}><Pencil className="size-4" /></IconButton>
                  </div>
                </td>
              </tr>
            ))}
            {visible.rows.length === 0 && (
              <tr><td colSpan={colSpan} className="px-3 py-8 text-center text-muted-foreground">No employees match these filters.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <Pager page={visible.page} pages={visible.pages} total={filtered.length} noun="employees" onPage={setPage} />
    </section>
  );
}

function StructureSheet({
  form,
  pending,
  departments,
  components,
  onChange,
  onClose,
  onSave,
}: {
  form: StructureForm | null;
  pending: boolean;
  departments: { id: string; name: string }[];
  components: { id: string; name: string }[];
  onChange: (form: StructureForm) => void;
  onClose: () => void;
  onSave: (form: StructureForm) => void;
}) {
  const readOnly = form?.mode === 'view';
  const [componentSearch, setComponentSearch] = useState('');
  const [componentsOpen, setComponentsOpen] = useState(false);
  const title =
    form?.mode === 'edit'
      ? 'Edit Salary Structure'
      : form?.mode === 'view'
        ? 'Salary Structure Details'
        : form?.mode === 'copy'
          ? 'Copy Salary Structure'
          : 'Create Salary Structure';
  const departmentName = form?.departmentId
    ? departments.find((item) => item.id === form.departmentId)?.name
    : 'All Departments';
  const headline = form?.name.trim()
    ? `${form.name.trim()}${form.code.trim() ? ` (${form.code.trim()})` : ''}`
    : title;
  const selectedComponents = components.filter((item) => form?.componentIds.includes(item.id));
  const visibleComponents = components.filter((item) => {
    const term = componentSearch.trim().toLowerCase();
    if (!term) return true;
    return item.name.toLowerCase().includes(term);
  });

  const toggleComponent = (id: string) => {
    if (!form || readOnly) return;
    onChange({
      ...form,
      componentIds: form.componentIds.includes(id)
        ? form.componentIds.filter((item) => item !== id)
        : [...form.componentIds, id],
    });
  };

  return (
    <Sheet open={form != null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        {form ? (
          <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-4">
            <div className="flex items-center gap-3 rounded-xl border bg-muted/40 p-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600">
                <Layers className="size-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate font-semibold">{headline}</p>
                <p className="text-sm text-muted-foreground">Salary structure · {departmentName || 'All Departments'}</p>
              </div>
            </div>

            <Field label="Structure Name" required>
              <Input value={form.name} disabled={readOnly} onChange={(event) => onChange({ ...form, name: event.target.value })} />
            </Field>
            <Field label="Code" required>
              <Input value={form.code} disabled={readOnly} onChange={(event) => onChange({ ...form, code: event.target.value })} />
            </Field>
            <Field label="Gross salary" required>
              <Input type="number" value={form.grossSalary} disabled={readOnly} onChange={(event) => onChange({ ...form, grossSalary: Number(event.target.value) || 0 })} />
            </Field>
            <Field label="Effective from" required>
              <Input type="date" value={form.effectiveFrom} disabled={readOnly} onChange={(event) => onChange({ ...form, effectiveFrom: event.target.value })} />
            </Field>
            <Field label="Department" required>
              <Select
                value={form.departmentId || 'all'}
                disabled={readOnly}
                onValueChange={(value) => onChange({ ...form, departmentId: value === 'all' ? null : value, setDepartment: true })}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Departments</SelectItem>
                  {departments.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <div className="space-y-2">
              <Label>
                Components
                <span className="text-destructive"> *</span>
              </Label>
              <Popover open={componentsOpen} onOpenChange={setComponentsOpen}>
                <PopoverTrigger asChild>
                  <Button type="button" variant="outline" disabled={readOnly} className="h-9 w-full justify-between font-normal">
                    <span className="truncate text-left">
                      {selectedComponents.length === 0
                        ? 'Select components'
                        : selectedComponents.length === 1
                          ? selectedComponents[0]?.name
                          : `${selectedComponents.length} components selected`}
                    </span>
                    <ChevronDown className="size-4 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] p-2">
                  <Input
                    value={componentSearch}
                    onChange={(event) => setComponentSearch(event.target.value)}
                    placeholder="Search components"
                    className="mb-2"
                  />
                  <div className="max-h-48 space-y-0.5 overflow-y-auto">
                    {components.length === 0 && (
                      <p className="px-2 py-2 text-sm text-muted-foreground">No salary components yet.</p>
                    )}
                    {components.length > 0 && visibleComponents.length === 0 && (
                      <p className="px-2 py-2 text-sm text-muted-foreground">Nothing matches this search.</p>
                    )}
                    {visibleComponents.map((item) => {
                      const selected = form.componentIds.includes(item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted"
                          onClick={() => toggleComponent(item.id)}
                        >
                          <Check className={`size-4 shrink-0 ${selected ? 'opacity-100' : 'opacity-0'}`} />
                          <span className="min-w-0 flex-1 truncate">{item.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </PopoverContent>
              </Popover>
              {selectedComponents.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {selectedComponents.map((item) => (
                    <span key={item.id} className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs">
                      {item.name}
                      {!readOnly ? (
                        <button
                          type="button"
                          aria-label={`Remove ${item.name}`}
                          className="rounded-full p-0.5 hover:bg-background"
                          onClick={() => toggleComponent(item.id)}
                        >
                          <X className="size-3" />
                        </button>
                      ) : null}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-3 border-t pt-3">
              <ToggleRow
                label="Active"
                hint="Inactive structures stay in history and cannot be used for new mapping."
                checked={form.isActive}
                disabled={readOnly}
                onChange={(checked) => onChange({ ...form, isActive: checked })}
              />
            </div>
          </div>
        ) : null}
        <SheetFooter className="flex-row justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>{readOnly ? 'Close' : 'Cancel'}</Button>
          {form && !readOnly ? (
            <Button type="button" disabled={pending || !form.code.trim() || !form.name.trim() || form.grossSalary <= 0} onClick={() => onSave(form)}>
              Save Changes
            </Button>
          ) : null}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function ToggleRow({
  label,
  hint,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <div className="flex items-center gap-1.5">
        <span>{label}</span>
        <Tooltip>
          <TooltipTrigger asChild>
            <button type="button" className="text-muted-foreground hover:text-foreground" aria-label={`${label} info`}>
              <Info className="size-3.5" />
            </button>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs">{hint}</TooltipContent>
        </Tooltip>
      </div>
      <Switch checked={checked} disabled={disabled} onCheckedChange={onChange} aria-label={label} />
    </div>
  );
}

function MappingSheet({
  form,
  pending,
  people,
  structures,
  showAmounts,
  onChange,
  onClose,
  onSave,
}: {
  form: MappingForm | null;
  pending: boolean;
  people: EmployeeSetupPerson[];
  structures: EmployeeSetupStructure[];
  showAmounts: boolean;
  onChange: (form: MappingForm) => void;
  onClose: () => void;
  onSave: (form: MappingForm) => void;
}) {
  const readOnly = form?.mode === 'view';
  const activeStructures = structures.filter((row) => row.isActive || row.id === form?.salaryStructureId);
  const person = people.find((item) => item.employeeId === form?.employeeId);
  const structure = structures.find((item) => item.id === form?.salaryStructureId);
  const title =
    form?.mode === 'edit' ? 'Edit Salary Mapping' : form?.mode === 'view' ? 'Salary Mapping Details' : 'Map Employee';
  const headline = person
    ? `${person.employeeName} (${person.employeeCode})`
    : title;
  return (
    <Sheet open={form != null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        {form ? (
          <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-4">
            <div className="flex items-center gap-3 rounded-xl border bg-muted/40 p-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600">
                <Link2 className="size-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate font-semibold">{headline}</p>
                <p className="text-sm text-muted-foreground">
                  {structure ? `${structure.code} · ${structure.name}` : 'Salary mapping'}
                </p>
              </div>
            </div>
            <Field label="Employee" required>
              <Select value={form.employeeId || undefined} disabled={readOnly || form.mode === 'edit'} onValueChange={(employeeId) => onChange({ ...form, employeeId })}>
                <SelectTrigger><SelectValue placeholder="Select employee" /></SelectTrigger>
                <SelectContent>
                  {people.map((item) => <SelectItem key={item.employeeId} value={item.employeeId}>{item.employeeCode} · {item.employeeName}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Salary structure" required>
              <Select value={form.salaryStructureId || undefined} disabled={readOnly} onValueChange={(salaryStructureId) => onChange({ ...form, salaryStructureId })}>
                <SelectTrigger><SelectValue placeholder="Select structure" /></SelectTrigger>
                <SelectContent>
                  {activeStructures.map((item) => <SelectItem key={item.id} value={item.id}>{item.code} · {item.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Structure gross">
              <Input value={showAmounts && structure?.grossSalary != null ? String(structure.grossSalary) : ''} disabled readOnly />
            </Field>
            <Field label="Effective date" required>
              <Input type="date" value={form.effectiveDate} disabled={readOnly} onChange={(event) => onChange({ ...form, effectiveDate: event.target.value })} />
            </Field>
            <p className="text-xs text-muted-foreground">Gross and Basic come from the selected salary structure. Payroll does not invent a percentage.</p>
          </div>
        ) : null}
        <SheetFooter className="flex-row justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>{readOnly ? 'Close' : 'Cancel'}</Button>
          {form && !readOnly ? (
            <Button type="button" disabled={pending || !form.employeeId || !form.salaryStructureId || !(structure?.grossSalary && structure.grossSalary > 0)} onClick={() => onSave(form)}>
              Save Changes
            </Button>
          ) : null}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function PanelHeader({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b p-4">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">{body}</p>
      </div>
      {action}
    </div>
  );
}

function Filters({ search, placeholder, onSearch, children }: { search: string; placeholder: string; onSearch: (value: string) => void; children: ReactNode }) {
  return (
    <div className="flex flex-wrap gap-2 p-4">
      <div className="relative min-w-56 flex-1">
        <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
        <Input value={search} onChange={(event) => onSearch(event.target.value)} placeholder={placeholder} className="pl-9" />
      </div>
      {children}
    </div>
  );
}

function FilterSelect({ value, onChange, allLabel, options }: { value: string; onChange: (value: string) => void; allLabel: string; options: { id: string; name: string }[] }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{allLabel}</SelectItem>
        {options.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

function ComponentPills({ names, title }: { names: string[]; title: string }) {
  const shown = names.slice(0, 4);
  const extra = names.length - shown.length;
  const [open, setOpen] = useState(false);
  if (names.length === 0) return <span className="text-muted-foreground">—</span>;
  return (
    <>
      <div className="flex flex-wrap gap-1">
        {shown.map((name) => <span key={name} className="rounded-full bg-sky-50 px-2 py-0.5 text-xs text-sky-700">{name}</span>)}
        {extra > 0 ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground hover:bg-accent"
                aria-label={`Show all ${names.length} components for ${title}`}
                onClick={() => setOpen(true)}
              >
                +{extra}
              </button>
            </TooltipTrigger>
            <TooltipContent
              side="right"
              sideOffset={8}
              className="max-w-xs border border-white/25 bg-white/10 p-3 text-foreground shadow-xl ring-1 ring-white/10 backdrop-blur-xl backdrop-saturate-150 [&>span]:hidden"
            >
              <p className="mb-2 text-sm font-medium">{title}</p>
              <div className="flex flex-wrap gap-1">
                {names.map((name, index) => (
                  <span key={`${name}-${index}`} className="rounded-full bg-sky-50 px-2 py-0.5 text-xs text-sky-700">{name}</span>
                ))}
              </div>
            </TooltipContent>
          </Tooltip>
        ) : null}
      </div>
      {extra > 0 ? (
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-sm">
            <SheetHeader>
              <SheetTitle>{title}</SheetTitle>
              <SheetDescription>All components in this structure.</SheetDescription>
            </SheetHeader>
            <SheetBody className="flex flex-row flex-wrap gap-2">
              {names.map((name, index) => (
                <span key={`${name}-${index}`} className="rounded-full bg-sky-50 px-2 py-0.5 text-xs text-sky-700">{name}</span>
              ))}
            </SheetBody>
          </SheetContent>
        </Sheet>
      ) : null}
    </>
  );
}

function StatusPill({ active, activeLabel, inactiveLabel }: { active: boolean; activeLabel: string; inactiveLabel: string }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
      {active ? activeLabel : inactiveLabel}
    </span>
  );
}

function IconButton({ label, disabled, onClick, children }: { label: string; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <Button type="button" size="icon" variant="ghost" aria-label={label} disabled={disabled} onClick={onClick}>
      {children}
    </Button>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: ReactNode }) {
  return (
    <label className="grid gap-1.5 text-sm">
      <Label>
        {label}
        {required ? <span className="text-destructive"> *</span> : null}
      </Label>
      {children}
    </label>
  );
}

function Kpi({
  tone,
  icon,
  label,
  hint,
  value,
  onClick,
}: {
  tone: 'blue' | 'green' | 'amber' | 'rose' | 'sky';
  icon: ReactNode;
  label: string;
  hint: string;
  value: number | string;
  onClick?: () => void;
}) {
  const metricTone = tone === 'sky' ? 'blue' : tone;
  const displayValue = typeof value === 'number' ? String(value) : value;
  return (
    <MetricCard
      label={label}
      value={displayValue}
      hint={hint}
      tone={metricTone}
      icon={icon}
      onClick={onClick}
    />
  );
}

function pageOf<T>(rows: T[], page: number) {
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  return { rows: rows.slice(start, start + PAGE_SIZE), page: current, pages, start: rows.length === 0 ? 0 : start + 1 };
}

function Pager({ page, pages, total, noun, onPage }: { page: number; pages: number; total: number; noun: string; onPage: (page: number) => void }) {
  const start = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const end = Math.min(page * PAGE_SIZE, total);
  return (
    <div className="flex items-center justify-between px-4 py-3 text-sm text-muted-foreground">
      <span>Showing {start} to {end} of {total} {noun}</span>
      <div className="flex gap-2">
        <Button type="button" size="sm" variant="outline" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</Button>
        <Button type="button" size="sm" variant="outline" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</Button>
      </div>
    </div>
  );
}
