import { Plus, Users } from 'lucide-react';
import { useMemo, useState } from 'react';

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

import { BulkAssignEmployeePayrollDialog } from '../components/BulkAssignEmployeePayrollDialog';
import { EmployeePayrollSetupDrawer } from '../components/EmployeePayrollSetupDrawer';
import { EmployeePayrollSetupForm } from '../components/EmployeePayrollSetupForm';
import { GlobalPayrollShell } from '../components/GlobalPayrollShell';
import {
  useGlobalPayrollEmployeePayrollSetup,
  useGlobalPayrollEmployeePayrollSetups,
  useGlobalPayrollLegalEntities,
  useGlobalPayrollOrganizations,
} from '../hooks/useGlobalPayroll';
import { formatShortDate, templateStatusTone } from '../utils/status';

export default function GlobalPayrollEmployeePayrollSetupPage() {
  const [search, setSearch] = useState('');
  const [orgFilter, setOrgFilter] = useState('all');
  const [leFilter, setLeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formMode, setFormMode] = useState<'add' | 'edit'>('add');

  const organizations = useGlobalPayrollOrganizations();
  const legalEntities = useGlobalPayrollLegalEntities();

  const listParams = useMemo(
    () => ({
      search: search.trim() || undefined,
      organizationId: orgFilter === 'all' ? undefined : orgFilter,
      legalEntityId: leFilter === 'all' ? undefined : leFilter,
      status: statusFilter === 'all' ? undefined : statusFilter,
    }),
    [search, orgFilter, leFilter, statusFilter],
  );

  const list = useGlobalPayrollEmployeePayrollSetups(listParams);
  const editing = useGlobalPayrollEmployeePayrollSetup(formOpen ? editingId : null);

  return (
    <GlobalPayrollShell
      title="Employee Payroll Setup"
      description="Assign organization, legal entity, pay frequency, salary and tax profile per employee. Strictly scoped to your company."
      actions={
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={() => setBulkOpen(true)}>
            <Users className="mr-1.5 h-4 w-4" />
            Bulk assign
          </Button>
          <Button
            type="button"
            onClick={() => {
              setFormMode('add');
              setEditingId(null);
              setFormOpen(true);
            }}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Assign employee
          </Button>
        </div>
      }
    >
      <div className="flex flex-wrap gap-2">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search employee…"
          className="h-9 max-w-xs"
        />
        <Select value={orgFilter} onValueChange={setOrgFilter}>
          <SelectTrigger className="h-9 w-48">
            <SelectValue placeholder="Organization" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All organizations</SelectItem>
            {(organizations.data ?? []).map((o) => (
              <SelectItem key={o.id} value={o.id}>
                {o.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={leFilter} onValueChange={setLeFilter}>
          <SelectTrigger className="h-9 w-48">
            <SelectValue placeholder="Legal entity" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All legal entities</SelectItem>
            {(legalEntities.data ?? []).map((e) => (
              <SelectItem key={e.id} value={e.id}>
                {e.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-9 w-36">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            {['all', 'Draft', 'Active', 'Inactive', 'Superseded'].map((s) => (
              <SelectItem key={s} value={s}>
                {s === 'all' ? 'All statuses' : s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {list.isError && (
        <p className="text-sm text-destructive">{getErrorMessage(list.error)}</p>
      )}

      <div className="overflow-hidden rounded-md border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-3 py-2.5 font-medium">Employee</th>
              <th className="px-3 py-2.5 font-medium">Category</th>
              <th className="px-3 py-2.5 font-medium">Organization</th>
              <th className="px-3 py-2.5 font-medium">Legal entity</th>
              <th className="px-3 py-2.5 font-medium">Frequency</th>
              <th className="px-3 py-2.5 font-medium">Base salary</th>
              <th className="px-3 py-2.5 font-medium">Effective</th>
              <th className="px-3 py-2.5 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {(list.data ?? []).map((row) => (
              <tr
                key={row.id}
                className="cursor-pointer border-t hover:bg-muted/30"
                onClick={() => {
                  setSelectedId(row.id);
                  setDrawerOpen(true);
                }}
              >
                <td className="px-3 py-2.5">
                  <div className="font-medium">{row.employeeName}</div>
                  <div className="text-xs text-muted-foreground">{row.employeeCode}</div>
                </td>
                <td className="px-3 py-2.5">
                  <div className="text-xs">{row.employeeCategory || '—'}</div>
                  {row.hasCategoryMappingWarning ? (
                    <div className="text-[10px] text-amber-700">Category warning</div>
                  ) : null}
                </td>
                <td className="px-3 py-2.5">{row.organizationName}</td>
                <td className="px-3 py-2.5">
                  {row.legalEntityName}
                  <div className="text-xs text-muted-foreground">{row.countryCode}</div>
                </td>
                <td className="px-3 py-2.5">{row.payFrequency}</td>
                <td className="px-3 py-2.5">
                  {row.baseSalary.toLocaleString()} {row.currencyCode}
                </td>
                <td className="px-3 py-2.5 text-xs">
                  {formatShortDate(row.effectiveFrom)} → {formatShortDate(row.effectiveTo) || 'open'}
                </td>
                <td className="px-3 py-2.5">
                  <StatusBadge label={row.status} tone={templateStatusTone(row.status)} />
                </td>
              </tr>
            ))}
            {(list.data ?? []).length === 0 && !list.isLoading && (
              <tr>
                <td colSpan={8} className="px-3 py-10 text-center text-muted-foreground">
                  No employee payroll setups yet. Assign an employee to get started.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <EmployeePayrollSetupDrawer
        id={selectedId}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onEdit={(id) => {
          setFormMode('edit');
          setEditingId(id);
          setFormOpen(true);
        }}
      />

      <EmployeePayrollSetupForm
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) {
            setEditingId(null);
            setFormMode('add');
          }
        }}
        mode={formMode}
        initial={editingId ? editing.data ?? null : null}
        isLoadingInitial={Boolean(editingId) && editing.isLoading}
        onSaved={(row) => {
          setSelectedId(row.id);
          setDrawerOpen(true);
        }}
      />

      <BulkAssignEmployeePayrollDialog open={bulkOpen} onOpenChange={setBulkOpen} />
    </GlobalPayrollShell>
  );
}
