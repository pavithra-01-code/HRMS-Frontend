import { ChevronLeft, ChevronRight, Eye, Pencil, Plus, Search, Upload, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getErrorMessage } from '@/services/api/apiErrorHandler';

import { useWorkspaceContext } from '../context/WorkspaceContext';
import {
  useEmployeePayrollSetupEmployees,
  useEmployeePayrollSetupSummary,
  useGlobalPayrollEmployeePayrollSetup,
  useGlobalPayrollEmployeePayrollSetups,
  useGlobalPayrollLegalEntities,
  useGlobalPayrollSalaryStructures,
} from '../hooks/useGlobalPayroll';
import { countryFlagEmoji, templateStatusTone } from '../utils/status';
import { BulkAssignEmployeePayrollDialog } from './BulkAssignEmployeePayrollDialog';
import { EmployeePayrollImportDialog } from './EmployeePayrollImportDialog';
import { EmployeePayrollSetupDrawer } from './EmployeePayrollSetupDrawer';
import { EmployeePayrollSetupForm } from './EmployeePayrollSetupForm';

function formatGrossSalary(amount: number, currencyCode?: string | null): string {
  if (!Number.isFinite(amount) || amount <= 0) return '—';
  const code = (currencyCode || 'INR').toUpperCase();
  if (code === 'INR') {
    return `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
  }
  return `${code} ${amount.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

function inferCountryCode(companyName?: string | null, fallback?: string | null): string {
  if (fallback) return fallback;
  const name = (companyName || '').toLowerCase();
  if (
    name.includes('uae') ||
    name.includes('dubai') ||
    name.includes('emirates') ||
    name.includes('abu dhabi') ||
    name.includes('finserv') ||
    name.includes('bullion') ||
    name.includes('fzco') ||
    name.includes('business solutions')
  ) {
    return 'AE';
  }
  return 'IN';
}

/** Prefer UAE operating-entity labels over generic LE / HRMS company names. */
function displayPayrollCompanyName(name?: string | null): string {
  const value = (name || '').trim();
  if (!value) return '';
  if (/aetram technologies uae/i.test(value) || /^aetram-ae$/i.test(value)) {
    return 'Aetram Business Solutions';
  }
  return value;
}

const PAGE_SIZE = 10;

export function EmployeePayrollSetupWorkspacePanel() {
  const workspace = useWorkspaceContext();
  const [search, setSearch] = useState('');
  const [entityFilter, setEntityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [structureFilter, setStructureFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formMode, setFormMode] = useState<'add' | 'edit'>('add');
  const [preselectedEmployeeId, setPreselectedEmployeeId] = useState<string>('');

  const listParams = useMemo(
    () => ({
      legalEntityId: workspace.legalEntityId || undefined,
      organizationId: workspace.organizationId || undefined,
    }),
    [workspace.legalEntityId, workspace.organizationId],
  );

  const summary = useEmployeePayrollSetupSummary(listParams);
  const list = useGlobalPayrollEmployeePayrollSetups(listParams);
  const employeeListParams = useMemo(
    () => ({
      legalEntityId: workspace.legalEntityId || undefined,
      organizationId: workspace.organizationId || undefined,
    }),
    [workspace.legalEntityId, workspace.organizationId],
  );
  const allEmployees = useEmployeePayrollSetupEmployees(employeeListParams);
  const legalEntities = useGlobalPayrollLegalEntities();
  const salaryStructures = useGlobalPayrollSalaryStructures({
    legalEntityId: workspace.legalEntityId || undefined,
  });

  const selectedLegalEntity = useMemo(
    () => (legalEntities.data ?? []).find((le) => le.id === workspace.legalEntityId) ?? null,
    [legalEntities.data, workspace.legalEntityId],
  );

  // Merge assigned Global Payroll profiles with all company employees so unassigned employees
  // appear with "No salary" (matching V1 Payroll Ops Employee Salaries).
  const mergedRows = useMemo(() => {
    const empById = new Map<string, (typeof allEmployees.data extends (infer E)[] | undefined ? E : never)>();
    for (const emp of allEmployees.data ?? []) {
      empById.set(emp.id, emp);
    }

    const profileByEmployeeId = new Map<string, (typeof list.data extends (infer U)[] | undefined ? U : never)>();
    const rows: Array<{
      rowKey: string;
      profileId: string | null;
      employeeId: string;
      employeeCode: string;
      employeeName: string;
      companyName: string;
      countryCode: string;
      departmentName: string;
      employeeCategory: string;
      salaryStructureId: string | null;
      baseSalary: number;
      currencyCode: string;
      status: string;
    }> = [];

    for (const p of list.data ?? []) {
      profileByEmployeeId.set(p.employeeId, p);
      const emp = empById.get(p.employeeId);
      const companyName = displayPayrollCompanyName(
        emp?.companyName || p.legalEntityName || selectedLegalEntity?.name || '',
      );
      rows.push({
        rowKey: p.id,
        profileId: p.id,
        employeeId: p.employeeId,
        employeeCode: p.employeeCode,
        employeeName: p.employeeName,
        companyName,
        countryCode: inferCountryCode(companyName, p.countryCode || selectedLegalEntity?.countryCode),
        departmentName: (emp?.departmentName || p.payrollGroup || '').trim(),
        employeeCategory: (p.employeeCategory || '').trim(),
        salaryStructureId: p.salaryStructureId ?? null,
        baseSalary: p.baseSalary,
        currencyCode: p.currencyCode || selectedLegalEntity?.currencyCode || 'INR',
        status: p.status,
      });
    }

    for (const emp of allEmployees.data ?? []) {
      if (profileByEmployeeId.has(emp.id)) continue;
      const companyName = displayPayrollCompanyName(emp.companyName || selectedLegalEntity?.name || '');
      rows.push({
        rowKey: `unassigned-${emp.id}`,
        profileId: null,
        employeeId: emp.id,
        employeeCode: emp.employeeCode,
        employeeName: emp.fullName,
        companyName,
        countryCode: inferCountryCode(companyName, selectedLegalEntity?.countryCode),
        departmentName: (emp.departmentName || '').trim(),
        employeeCategory: '',
        salaryStructureId: null,
        baseSalary: 0,
        currencyCode: selectedLegalEntity?.currencyCode || 'INR',
        status: 'No salary',
      });
    }

    return rows.sort((a, b) => a.employeeCode.localeCompare(b.employeeCode));
  }, [list.data, allEmployees.data, selectedLegalEntity]);

  const structureNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of salaryStructures.data ?? []) {
      map.set(s.id, `${s.code} · ${s.name}`);
    }
    return map;
  }, [salaryStructures.data]);

  const companyOptions = useMemo(() => {
    const set = new Set<string>();
    for (const row of mergedRows) {
      if (row.companyName) set.add(row.companyName);
    }
    return Array.from(set).sort();
  }, [mergedRows]);

  const departmentOptions = useMemo(() => {
    const set = new Set<string>();
    for (const row of mergedRows) {
      if (row.departmentName) set.add(row.departmentName);
    }
    return Array.from(set).sort();
  }, [mergedRows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mergedRows.filter((row) => {
      if (entityFilter !== 'all' && row.companyName !== entityFilter) return false;
      if (categoryFilter !== 'all' && row.departmentName !== categoryFilter) return false;
      if (structureFilter !== 'all' && (row.salaryStructureId || '') !== structureFilter) {
        return false;
      }
      if (statusFilter === 'active' && !(row.baseSalary > 0 && row.status.toLowerCase() === 'active')) {
        return false;
      }
      if (statusFilter === 'none' && row.baseSalary > 0) {
        return false;
      }
      if (
        statusFilter !== 'all' &&
        statusFilter !== 'active' &&
        statusFilter !== 'none' &&
        row.status.toLowerCase() !== statusFilter.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        row.employeeCode.toLowerCase().includes(q) ||
        row.employeeName.toLowerCase().includes(q) ||
        row.companyName.toLowerCase().includes(q) ||
        row.departmentName.toLowerCase().includes(q)
      );
    });
  }, [mergedRows, search, entityFilter, categoryFilter, structureFilter, statusFilter]);

  const editingDetail = useGlobalPayrollEmployeePayrollSetup(formOpen ? editingId : null);

  useEffect(() => {
    setPage(1);
  }, [search, entityFilter, categoryFilter, structureFilter, statusFilter, workspace.legalEntityId, workspace.organizationId]);

  useEffect(() => {
    // Drop stale company filter when the workspace Legal Entity changes.
    setEntityFilter('all');
    setCategoryFilter('all');
    setStructureFilter('all');
  }, [workspace.legalEntityId, workspace.organizationId]);

  const totalRows = filteredRows.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pageRows = filteredRows.slice(startIdx, startIdx + PAGE_SIZE);

  return (
    <div className="flex h-full min-h-[420px] flex-col gap-4 rounded-xl border bg-card p-5">
      {/* Header matching Employee Salaries */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">Employee Salaries</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Set and manage individual employee salary details. Gross salary is specific to each
            employee.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => setImportOpen(true)}>
            <Upload className="mr-1.5 h-3.5 w-3.5" />
            Import
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => setBulkOpen(true)}>
            <Users className="mr-1.5 h-3.5 w-3.5" />
            Bulk
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setFormMode('add');
              setEditingId(null);
              setPreselectedEmployeeId('');
              setFormOpen(true);
            }}
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Add Salary
          </Button>
        </div>
      </div>

      {/* 5-control filter bar */}
      <div className="grid gap-2 md:grid-cols-[minmax(220px,1.5fr)_repeat(4,minmax(140px,1fr))]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by employee name, ID, company or department..."
            className="h-9 pl-8"
          />
        </div>

        <Select value={entityFilter} onValueChange={setEntityFilter}>
          <SelectTrigger className="h-9">
            <SelectValue placeholder="All Companies" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Companies</SelectItem>
            {companyOptions.map((name) => (
              <SelectItem key={name} value={name}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="h-9">
            <SelectValue placeholder="All Departments" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Departments</SelectItem>
            {departmentOptions.map((dept) => (
              <SelectItem key={dept} value={dept}>
                {dept}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={structureFilter} onValueChange={setStructureFilter}>
          <SelectTrigger className="h-9">
            <SelectValue placeholder="All Structures" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Structures</SelectItem>
            {(salaryStructures.data ?? []).map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.code}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-9">
            <SelectValue placeholder="All Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="none">No salary</SelectItem>
            <SelectItem value="Draft">Draft</SelectItem>
            <SelectItem value="Inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {list.isError && <p className="text-sm text-destructive">{getErrorMessage(list.error)}</p>}

      {/* Employee Salaries Table */}
      <div className="overflow-x-auto rounded-md border">
        <table className="w-full min-w-[860px] text-sm">
          <thead className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
            <tr>
              <th className="w-12 px-3 py-2.5 font-medium">#</th>
              <th className="px-3 py-2.5 font-medium">Employee ID</th>
              <th className="px-3 py-2.5 font-medium">Employee Name</th>
              <th className="px-3 py-2.5 font-medium">Company</th>
              <th className="px-3 py-2.5 font-medium">Country</th>
              <th className="px-3 py-2.5 font-medium">Department</th>
              <th className="px-3 py-2.5 font-medium">Category</th>
              <th className="px-3 py-2.5 font-medium">Salary Structure</th>
              <th className="px-3 py-2.5 font-medium">Gross Salary</th>
              <th className="px-3 py-2.5 font-medium">Status</th>
              <th className="px-3 py-2.5 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.isLoading || allEmployees.isLoading ? (
              <tr>
                <td colSpan={11} className="px-3 py-8 text-center text-muted-foreground">
                  Loading employee salaries…
                </td>
              </tr>
            ) : pageRows.length === 0 ? (
              <tr>
                <td colSpan={11} className="px-3 py-8 text-center text-muted-foreground">
                  No employee salaries match this filter.
                </td>
              </tr>
            ) : (
              pageRows.map((row, index) => {
                const hasSalary = row.baseSalary > 0;
                const statusLabel = hasSalary ? row.status || 'Active' : 'No salary';
                const statusTone = hasSalary ? templateStatusTone(row.status) : 'danger';
                return (
                  <tr
                    key={row.rowKey}
                    className="cursor-pointer border-b last:border-0 hover:bg-muted/30"
                    onClick={() => {
                      if (row.profileId) {
                        setSelectedId(row.profileId);
                        setDrawerOpen(true);
                      } else {
                        setFormMode('add');
                        setEditingId(null);
                        setPreselectedEmployeeId(row.employeeId);
                        setFormOpen(true);
                      }
                    }}
                  >
                    <td className="px-3 py-3 text-muted-foreground">{startIdx + index + 1}</td>
                    <td className="px-3 py-3 font-medium">{row.employeeCode}</td>
                    <td className="px-3 py-3">{row.employeeName}</td>
                    <td className="px-3 py-3">{row.companyName || '—'}</td>
                    <td className="px-3 py-3">
                      {row.countryCode ? (
                        <span
                          className="inline-flex size-6 items-center justify-center rounded-full border bg-card text-sm"
                          title={row.countryCode}
                        >
                          {countryFlagEmoji(row.countryCode)}
                        </span>
                      ) : (
                        <span className="text-sm text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3">{row.departmentName || '—'}</td>
                    <td className="px-3 py-3">
                      {row.employeeCategory ? (
                        <span className="inline-flex items-center rounded-md border bg-muted/40 px-2 py-0.5 text-xs font-medium text-foreground">
                          {row.employeeCategory}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      {row.salaryStructureId
                        ? (structureNameById.get(row.salaryStructureId) ?? 'Assigned')
                        : '—'}
                    </td>
                    <td className="px-3 py-3 tabular-nums">
                      {formatGrossSalary(row.baseSalary, row.currencyCode)}
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge label={statusLabel} tone={statusTone} />
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          aria-label={`View ${row.employeeName}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (row.profileId) {
                              setSelectedId(row.profileId);
                              setDrawerOpen(true);
                            } else {
                              setFormMode('add');
                              setEditingId(null);
                              setPreselectedEmployeeId(row.employeeId);
                              setFormOpen(true);
                            }
                          }}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          aria-label={`Edit ${row.employeeName}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setFormMode('edit');
                            setEditingId(row.profileId);
                            setPreselectedEmployeeId(row.profileId ? '' : row.employeeId);
                            setFormOpen(true);
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalRows > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            Showing {startIdx + 1}–{Math.min(startIdx + PAGE_SIZE, totalRows)} of {totalRows}{' '}
            employees
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 px-2.5"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="mr-1 h-3.5 w-3.5" />
              Prev
            </Button>
            <span className="px-2 font-medium text-foreground">
              Page {safePage} of {totalPages}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 px-2.5"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
              <ChevronRight className="ml-1 h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      ) : null}

      <EmployeePayrollSetupDrawer
        id={selectedId}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onEdit={(id) => {
          setFormMode('edit');
          setEditingId(id);
          setPreselectedEmployeeId('');
          setFormOpen(true);
        }}
      />

      <EmployeePayrollSetupForm
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) {
            setPreselectedEmployeeId('');
            setEditingId(null);
            setFormMode('add');
          }
        }}
        mode={formMode}
        initial={editingId ? editingDetail.data ?? null : null}
        isLoadingInitial={Boolean(editingId) && editingDetail.isLoading}
        defaults={{
          organizationId: workspace.organizationId || '',
          legalEntityId: workspace.legalEntityId || '',
          employeeId: preselectedEmployeeId || undefined,
        }}
        onSaved={(row) => {
          setSelectedId(row.id);
          setDrawerOpen(true);
          void list.refetch();
          void summary.refetch();
        }}
      />

      <BulkAssignEmployeePayrollDialog
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        defaults={{
          organizationId: workspace.organizationId || undefined,
          legalEntityId: workspace.legalEntityId || undefined,
        }}
      />

      <EmployeePayrollImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        onImported={() => {
          void list.refetch();
          void summary.refetch();
        }}
      />
    </div>
  );
}
