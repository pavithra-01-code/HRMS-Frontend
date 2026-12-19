import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import { CheckCircle2, FileText, Mail, Plus, XCircle } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';

import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { TableRowIconActions } from '@/components/common/EditDeleteIconButtons';
import { FilterPanel } from '@/components/common/FilterPanel';
import { FilterSelect } from '@/components/common/FilterSelect';
import { MetricCard } from '@/components/common/MetricCard';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import type { AccentTone } from '@/components/common/tones';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { PageNotice } from '@/components/feedback/PageNotice';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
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
import { Textarea } from '@/components/ui/textarea';
import { ModuleSectionTabs } from '@/components/navigation/ModuleSectionTabs';
import { LifecycleOpsShell } from '@/modules/lifecycle-ops/components/LifecycleOpsShell';
import { AetramEmailPreview } from '@/modules/settings-ops/components/AetramEmailPreview';
import { EmailLookEditor } from '@/modules/settings-ops/components/EmailLookEditor';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  organizationApi,
  organizationKeys,
  type CompanyProfile,
  type DepartmentRow,
  type DesignationRow,
  type SaveCompany,
  type SaveDepartment,
  type SaveDesignation,
} from '@/services/hrms/organization';
import {
  systemApi,
  workspaceKeys,
  type EmailTemplateRow,
  type Recipient,
  type SystemLookups,
} from '@/services/hrms/workspace';
import { notify } from '@/services/notification/toast.service';
import type { Option } from '@/types/common/common.types';
import { cn } from '@/utils/cn';

const companyColumn = createColumnHelper<CompanyProfile>();
const departmentColumn = createColumnHelper<DepartmentRow>();
const designationColumn = createColumnHelper<DesignationRow>();

const STATUS_OPTIONS: Option[] = [
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
];

const LEAD_OPTIONS: Option[] = [
  { value: 'true', label: 'Yes' },
  { value: 'false', label: 'No' },
];

const FALLBACK_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function blankCompany(): SaveCompany {
  return {
    code: '',
    name: '',
    legalName: null,
    registrationNo: null,
    taxNo: null,
    email: null,
    phone: null,
    website: null,
    addressLine1: null,
    addressLine2: null,
    city: null,
    state: null,
    postalCode: null,
    country: 'India',
    timeZoneId: 'India Standard Time',
    currencyCode: 'INR',
    fiscalYearStartMonth: 4,
    isActive: true,
  };
}

function companyToSave(row: CompanyProfile): SaveCompany & { id: string } {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    legalName: row.legalName ?? '',
    registrationNo: row.registrationNo ?? '',
    taxNo: row.taxNo ?? '',
    email: row.email ?? '',
    phone: row.phone ?? '',
    website: row.website ?? '',
    addressLine1: row.addressLine1 ?? '',
    addressLine2: row.addressLine2 ?? '',
    city: row.city ?? '',
    state: row.state ?? '',
    postalCode: row.postalCode ?? '',
    country: row.country ?? '',
    timeZoneId: row.timeZoneId,
    currencyCode: row.currencyCode,
    fiscalYearStartMonth: row.fiscalYearStartMonth,
    isActive: row.isActive,
  };
}

function companyLabel(row: { companyCode?: string | null; companyName?: string | null }) {
  return [row.companyCode, row.companyName].filter(Boolean).join(' - ') || '—';
}

export function CompanyProfilePage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<string>();
  const [form, setForm] = useState<(SaveCompany & { id?: string }) | null>(null);
  const lookups = useQuery({ queryKey: organizationKeys.lookups, queryFn: organizationApi.lookups });
  const filters = useMemo(
    () => ({ searchTerm: search || undefined, status: status || undefined }),
    [search, status],
  );
  const list = useQuery({
    queryKey: organizationKeys.companies(filters),
    queryFn: () => organizationApi.companies(filters),
  });
  const save = useMutation({
    mutationFn: (body: SaveCompany & { id?: string }) => {
      const { id, ...dto } = body;
      const payload: SaveCompany = {
        ...dto,
        fiscalYearStartMonth: Number(dto.fiscalYearStartMonth) || 4,
      };
      return id ? organizationApi.updateCompany(id, payload) : organizationApi.createCompany(payload);
    },
    onSuccess: async () => {
      notify.success('Company saved');
      setForm(null);
      await queryClient.invalidateQueries({ queryKey: organizationKeys.all });
    },
    onError: (error) => notify.error(error, 'Save failed'),
  });
  const remove = useMutation({
    mutationFn: organizationApi.deleteCompany,
    onSuccess: async () => {
      notify.success('Company deleted');
      await queryClient.invalidateQueries({ queryKey: organizationKeys.all });
    },
    onError: (error) => notify.error(error, 'Delete failed'),
  });

  const rows = list.data?.items ?? [];
  const timeZones = lookups.data?.timeZones?.length ? lookups.data.timeZones : ['India Standard Time', 'UTC'];
  const currencies = lookups.data?.currencies?.length ? lookups.data.currencies : ['INR'];
  const months = lookups.data?.months?.length ? lookups.data.months : FALLBACK_MONTHS;

  const columns = useMemo(
    () => [
      companyColumn.accessor('name', {
        header: 'Company',
        meta: { label: 'Company' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <div>
            <p className="font-medium">
              {original.name} ({original.code})
            </p>
            <p className="text-sm text-muted-foreground">
              {[original.legalName, original.city, original.country].filter(Boolean).join(' · ') || '—'}
            </p>
          </div>
        ),
      }),
      companyColumn.accessor('code', {
        header: 'Code',
        meta: { label: 'Code', cellClassName: 'font-mono text-xs' },
      }),
      companyColumn.accessor((row) => row.city || '—', {
        id: 'city',
        header: 'City',
        meta: { label: 'City' },
      }),
      companyColumn.accessor('currencyCode', {
        header: 'Currency',
        meta: { label: 'Currency' },
      }),
      companyColumn.accessor('isActive', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => (
          <StatusBadge
            label={getValue() ? 'Active' : 'Inactive'}
            tone={getValue() ? 'success' : 'neutral'}
          />
        ),
      }),
      companyColumn.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { label: 'Actions', headerClassName: 'text-right', cellClassName: 'text-right' },
        enableSorting: false,
        cell: ({ row: { original } }) => {
          const openForm = () => setForm(companyToSave(original));
          return (
            <TableRowIconActions
              onView={openForm}
              onEdit={openForm}
              onDelete={() => {
                if (window.confirm('Delete company? This action cannot be undone.')) {
                  remove.mutate(original.id);
                }
              }}
            />
          );
        },
      }),
    ],
    [remove],
  );

  return (
    <LifecycleOpsShell
      title="Company profile"
      description="Manage organisation details, registration, and contact information."
      actions={
        <Button type="button" onClick={() => setForm(blankCompany())}>
          Add company
        </Button>
      }
    >
      {list.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(list.error)}
        </p>
      ) : (
        <DataTable
          columns={columns}
          data={rows}
          isLoading={list.isLoading}
          isFetching={list.isFetching}
          getRowId={(row) => row.id}
          empty={<EmptyState title="No companies found." />}
          toolbar={(table) => (
            <DataTableToolbar
              table={table}
              search={
                <SearchInput onSearch={setSearch} placeholder="Search name, code or email" />
              }
              filters={
                <FilterSelect
                  label="Statuses"
                  value={status}
                  options={STATUS_OPTIONS}
                  onChange={setStatus}
                />
              }
            />
          )}
        />
      )}
      <FormDialog
        open={Boolean(form)}
        title={form?.id ? 'Edit company' : 'Add company'}
        wide
        onClose={() => setForm(null)}
        pending={save.isPending}
        onSave={() => {
          if (!form?.name.trim() || !form.code.trim()) {
            notify.error(new Error('Code and name are required.'), 'Validation');
            return;
          }
          save.mutate(form);
        }}
      >
        {form ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Code *">
              <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} />
            </Field>
            <Field label="Name *">
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="Legal name">
              <Input value={form.legalName ?? ''} onChange={(e) => setForm({ ...form, legalName: e.target.value })} />
            </Field>
            <Field label="Registration no">
              <Input
                value={form.registrationNo ?? ''}
                onChange={(e) => setForm({ ...form, registrationNo: e.target.value })}
              />
            </Field>
            <Field label="Tax no">
              <Input value={form.taxNo ?? ''} onChange={(e) => setForm({ ...form, taxNo: e.target.value })} />
            </Field>
            <Field label="Email">
              <Input value={form.email ?? ''} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </Field>
            <Field label="Phone">
              <Input value={form.phone ?? ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </Field>
            <Field label="Website">
              <Input value={form.website ?? ''} onChange={(e) => setForm({ ...form, website: e.target.value })} />
            </Field>
            <Field label="Address">
              <Input
                value={form.addressLine1 ?? ''}
                onChange={(e) => setForm({ ...form, addressLine1: e.target.value })}
              />
            </Field>
            <Field label="Address line 2">
              <Input
                value={form.addressLine2 ?? ''}
                onChange={(e) => setForm({ ...form, addressLine2: e.target.value })}
              />
            </Field>
            <Field label="City">
              <Input value={form.city ?? ''} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </Field>
            <Field label="State">
              <Input value={form.state ?? ''} onChange={(e) => setForm({ ...form, state: e.target.value })} />
            </Field>
            <Field label="Postal code">
              <Input
                value={form.postalCode ?? ''}
                onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
              />
            </Field>
            <Field label="Country">
              <Input value={form.country ?? ''} onChange={(e) => setForm({ ...form, country: e.target.value })} />
            </Field>
            <Field label="Time zone">
              <Select value={form.timeZoneId} onValueChange={(timeZoneId) => setForm({ ...form, timeZoneId })}>
                <SelectTrigger>
                  <SelectValue placeholder="India Standard Time" />
                </SelectTrigger>
                <SelectContent>
                  {timeZones.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Currency">
              <Select value={form.currencyCode} onValueChange={(currencyCode) => setForm({ ...form, currencyCode })}>
                <SelectTrigger>
                  <SelectValue placeholder="INR" />
                </SelectTrigger>
                <SelectContent>
                  {currencies.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Fiscal year starts">
              <Select
                value={String(form.fiscalYearStartMonth)}
                onValueChange={(month) => setForm({ ...form, fiscalYearStartMonth: Number(month) })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {months.map((name, index) => (
                    <SelectItem key={name} value={String(index + 1)}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <div className="flex items-center gap-2 pt-6">
              <Checkbox
                id="company-active"
                checked={form.isActive}
                onCheckedChange={(checked) => setForm({ ...form, isActive: checked === true })}
              />
              <label htmlFor="company-active" className="text-sm">
                Active
              </label>
            </div>
          </div>
        ) : null}
      </FormDialog>
    </LifecycleOpsShell>
  );
}

export function DepartmentsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [companyId, setCompanyId] = useState<string>();
  const [status, setStatus] = useState<string>();
  const lookups = useQuery({ queryKey: organizationKeys.lookups, queryFn: organizationApi.lookups });
  const filters = useMemo(
    () => ({
      searchTerm: search || undefined,
      companyId: companyId || undefined,
      status: status || undefined,
    }),
    [search, companyId, status],
  );
  const list = useQuery({
    queryKey: organizationKeys.departments(filters),
    queryFn: () => organizationApi.departments(filters),
  });
  const [form, setForm] = useState<(SaveDepartment & { id?: string }) | null>(null);
  const save = useMutation({
    mutationFn: (body: SaveDepartment & { id?: string }) => {
      if (!body.companyId || !body.name.trim()) throw new Error('Organization and department name are required.');
      const { id, ...dto } = body;
      return id ? organizationApi.updateDepartment(id, dto) : organizationApi.createDepartment(dto);
    },
    onSuccess: async () => {
      notify.success('Department saved');
      setForm(null);
      await queryClient.invalidateQueries({ queryKey: organizationKeys.all });
    },
    onError: (error) => notify.error(error, 'Save failed'),
  });
  const remove = useMutation({
    mutationFn: organizationApi.deleteDepartment,
    onSuccess: async () => {
      notify.success('Department deleted');
      await queryClient.invalidateQueries({ queryKey: organizationKeys.all });
    },
    onError: (error) => notify.error(error, 'Delete failed'),
  });
  const rows = list.data?.items ?? [];
  const companies = lookups.data?.companies ?? [];
  const companyOptions: Option[] = companies.map((company) => ({
    value: company.id,
    label: company.name,
  }));

  const columns = useMemo(
    () => [
      departmentColumn.accessor('name', {
        header: 'Department',
        meta: { label: 'Department' },
        enableHiding: false,
        cell: ({ getValue }) => <span className="font-medium">{getValue()}</span>,
      }),
      departmentColumn.accessor((row) => row.code || '—', {
        id: 'code',
        header: 'Code',
        meta: { label: 'Code', cellClassName: 'font-mono text-xs' },
      }),
      departmentColumn.accessor((row) => companyLabel(row), {
        id: 'company',
        header: 'Organization',
        meta: { label: 'Organization' },
      }),
      departmentColumn.accessor('isActive', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => (
          <StatusBadge
            label={getValue() ? 'Active' : 'Inactive'}
            tone={getValue() ? 'success' : 'neutral'}
          />
        ),
      }),
      departmentColumn.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { label: 'Actions', headerClassName: 'text-right', cellClassName: 'text-right' },
        enableSorting: false,
        cell: ({ row: { original } }) => {
          const openForm = () =>
            setForm({
              id: original.id,
              companyId: original.companyId,
              name: original.name,
              code: original.code ?? '',
              isActive: original.isActive,
            });
          return (
            <TableRowIconActions
              onView={openForm}
              onEdit={openForm}
              onDelete={() => {
                if (window.confirm('Delete department? This action cannot be undone.')) {
                  remove.mutate(original.id);
                }
              }}
            />
          );
        },
      }),
    ],
    [remove],
  );

  return (
    <LifecycleOpsShell
      title="Departments"
      description="Organisation departments."
      actions={
        <Button
          type="button"
          onClick={() =>
            setForm({
              companyId: companies[0]?.id ?? '',
              name: '',
              code: '',
              isActive: true,
            })
          }
        >
          Add department
        </Button>
      }
    >
      <ModuleSectionTabs />
      {list.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(list.error)}
        </p>
      ) : (
        <DataTable
          columns={columns}
          data={rows}
          isLoading={list.isLoading}
          isFetching={list.isFetching}
          getRowId={(row) => row.id}
          empty={<EmptyState title="No departments found." />}
          toolbar={(table) => (
            <DataTableToolbar
              table={table}
              search={
                <SearchInput onSearch={setSearch} placeholder="Search name, code or email" />
              }
              filters={
                <>
                  <FilterSelect
                    label="Organizations"
                    value={companyId}
                    options={companyOptions}
                    onChange={setCompanyId}
                  />
                  <FilterSelect
                    label="Statuses"
                    value={status}
                    options={STATUS_OPTIONS}
                    onChange={setStatus}
                  />
                </>
              }
            />
          )}
        />
      )}
      <FormDialog
        open={Boolean(form)}
        title={form?.id ? 'Edit department' : 'Add department'}
        onClose={() => setForm(null)}
        pending={save.isPending}
        onSave={() => form && save.mutate(form)}
      >
        {form ? (
          <div className="grid gap-3">
            <Field label="Organization *">
              <Select
                value={form.companyId || '__none'}
                onValueChange={(value) => setForm({ ...form, companyId: value === '__none' ? '' : value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select organization" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">Select organization</SelectItem>
                  {companies.map((company) => (
                    <SelectItem key={company.id} value={company.id}>
                      {company.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Department name *">
              <Input
                maxLength={200}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </Field>
            <Field label="Code">
              <Input
                placeholder="Generated from the name when blank"
                value={form.code ?? ''}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              />
            </Field>
            <div className="flex items-center gap-2">
              <Checkbox
                id="dept-active"
                checked={form.isActive}
                onCheckedChange={(checked) => setForm({ ...form, isActive: checked === true })}
              />
              <label htmlFor="dept-active" className="text-sm">
                Active
              </label>
            </div>
          </div>
        ) : null}
      </FormDialog>
    </LifecycleOpsShell>
  );
}

export function DesignationsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [companyId, setCompanyId] = useState<string>();
  const [status, setStatus] = useState<string>();
  const [isLead, setIsLead] = useState<string>();
  const lookups = useQuery({ queryKey: organizationKeys.lookups, queryFn: organizationApi.lookups });
  const filters = useMemo(
    () => ({
      searchTerm: search || undefined,
      companyId: companyId || undefined,
      status: status || undefined,
      isLead: isLead || undefined,
    }),
    [search, companyId, status, isLead],
  );
  const list = useQuery({
    queryKey: organizationKeys.designations(filters),
    queryFn: () => organizationApi.designations(filters),
  });
  const [form, setForm] = useState<(SaveDesignation & { id?: string }) | null>(null);
  const save = useMutation({
    mutationFn: (body: SaveDesignation & { id?: string }) => {
      if (!body.name.trim()) throw new Error('Designation name is required.');
      const { id, ...dto } = body;
      return id ? organizationApi.updateDesignation(id, dto) : organizationApi.createDesignation(dto);
    },
    onSuccess: async () => {
      notify.success('Designation saved');
      setForm(null);
      await queryClient.invalidateQueries({ queryKey: organizationKeys.all });
    },
    onError: (error) => notify.error(error, 'Save failed'),
  });
  const remove = useMutation({
    mutationFn: organizationApi.deleteDesignation,
    onSuccess: async () => {
      notify.success('Designation deleted');
      await queryClient.invalidateQueries({ queryKey: organizationKeys.all });
    },
    onError: (error) => notify.error(error, 'Delete failed'),
  });
  const rows = list.data?.items ?? [];
  const companies = lookups.data?.companies ?? [];
  const companyOptions: Option[] = companies.map((company) => ({
    value: company.id,
    label: company.name,
  }));

  const columns = useMemo(
    () => [
      designationColumn.accessor('name', {
        header: 'Designation',
        meta: { label: 'Designation' },
        enableHiding: false,
        cell: ({ getValue }) => <span className="font-medium">{getValue()}</span>,
      }),
      designationColumn.accessor((row) => companyLabel(row), {
        id: 'company',
        header: 'Organization',
        meta: { label: 'Organization' },
      }),
      designationColumn.accessor('isLead', {
        header: 'Lead',
        meta: { label: 'Lead' },
        cell: ({ getValue }) => (getValue() ? 'Yes' : 'No'),
      }),
      designationColumn.accessor('isActive', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => (
          <StatusBadge
            label={getValue() ? 'Active' : 'Inactive'}
            tone={getValue() ? 'success' : 'neutral'}
          />
        ),
      }),
      designationColumn.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { label: 'Actions', headerClassName: 'text-right', cellClassName: 'text-right' },
        enableSorting: false,
        cell: ({ row: { original } }) => {
          const openForm = () =>
            setForm({
              id: original.id,
              companyId: original.companyId,
              name: original.name,
              code: original.code ?? '',
              isLead: original.isLead,
              isActive: original.isActive,
            });
          return (
            <TableRowIconActions
              onView={openForm}
              onEdit={openForm}
              onDelete={() => {
                if (window.confirm('Delete designation? This action cannot be undone.')) {
                  remove.mutate(original.id);
                }
              }}
            />
          );
        },
      }),
    ],
    [remove],
  );

  return (
    <LifecycleOpsShell
      title="Designations"
      description="Job titles used on invitations, attendance and notification rules."
      actions={
        <Button
          type="button"
          onClick={() => setForm({ companyId: '', name: '', code: '', isLead: false, isActive: true })}
        >
          Add designation
        </Button>
      }
    >
      {list.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(list.error)}
        </p>
      ) : (
        <DataTable
          columns={columns}
          data={rows}
          isLoading={list.isLoading}
          isFetching={list.isFetching}
          getRowId={(row) => row.id}
          empty={<EmptyState title="No designations found." />}
          toolbar={(table) => (
            <DataTableToolbar
              table={table}
              search={
                <SearchInput onSearch={setSearch} placeholder="Search name, code or email" />
              }
              filters={
                <>
                  <FilterSelect
                    label="Organizations"
                    value={companyId}
                    options={companyOptions}
                    onChange={setCompanyId}
                  />
                  <FilterSelect
                    label="Lead roles"
                    value={isLead}
                    options={LEAD_OPTIONS}
                    onChange={setIsLead}
                  />
                  <FilterSelect
                    label="Statuses"
                    value={status}
                    options={STATUS_OPTIONS}
                    onChange={setStatus}
                  />
                </>
              }
            />
          )}
        />
      )}
      <FormDialog
        open={Boolean(form)}
        title={form?.id ? 'Edit designation' : 'Add designation'}
        onClose={() => setForm(null)}
        pending={save.isPending}
        onSave={() => form && save.mutate(form)}
      >
        {form ? (
          <div className="grid gap-3">
            <Field label="Organization">
              <Select
                value={form.companyId || '__none'}
                onValueChange={(value) => setForm({ ...form, companyId: value === '__none' ? '' : value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All / current organization" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">All / current organization</SelectItem>
                  {companies.map((company) => (
                    <SelectItem key={company.id} value={company.id}>
                      {company.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Name *">
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </Field>
              <Field label="Code">
                <Input
                  value={form.code ?? ''}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                />
              </Field>
            </div>
            <div className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={form.isLead}
                  onCheckedChange={(checked) => setForm({ ...form, isLead: checked === true })}
                />
                Is lead
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={form.isActive}
                  onCheckedChange={(checked) => setForm({ ...form, isActive: checked === true })}
                />
                Active
              </label>
            </div>
          </div>
        ) : null}
      </FormDialog>
    </LifecycleOpsShell>
  );
}

const emailTemplateColumn = createColumnHelper<EmailTemplateRow>();

export function EmailTemplatesPage() {
  const queryClient = useQueryClient();
  const [query, setQuery] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [status, setStatus] = useState<string>();
  const list = useQuery({
    queryKey: workspaceKeys.templates({ pageNumber: 1, pageSize: 200 }),
    queryFn: () => systemApi.templates({ pageNumber: 1, pageSize: 200 }),
  });
  const emailLook = useQuery({
    queryKey: workspaceKeys.emailLook,
    queryFn: systemApi.emailLook,
  });
  const [form, setForm] = useState<{
    id?: string;
    name: string;
    subject: string;
    body: string;
    isActive: boolean;
  } | null>(null);

  const save = useMutation({
    mutationFn: () => {
      if (!form?.name.trim() || !form.subject.trim() || !form.body.trim()) {
        throw new Error('Name, subject and HTML body are required.');
      }
      return systemApi.saveTemplate(form.id, {
        name: form.name,
        subject: form.subject,
        body: form.body,
        isActive: form.isActive,
      });
    },
    onSuccess: async () => {
      notify.success('Email template saved');
      setForm(null);
      await queryClient.invalidateQueries({ queryKey: workspaceKeys.system });
    },
    onError: (error) => notify.error(error, 'Save failed'),
  });

  const remove = useMutation({
    mutationFn: (id: string) => systemApi.deleteTemplate(id),
    onSuccess: async () => {
      notify.success('Email template deleted');
      await queryClient.invalidateQueries({ queryKey: workspaceKeys.system });
    },
    onError: (error) => notify.error(error, 'Delete failed'),
  });

  const openForm = async (id: string) => {
    try {
      const detail = await systemApi.template(id);
      setForm({
        id: detail.id,
        name: detail.name,
        subject: detail.subject,
        body: detail.bodyHtml,
        isActive: detail.isActive,
      });
    } catch (error) {
      notify.error(error, 'Could not load template');
    }
  };

  const rows = list.data?.items ?? [];
  const activeCount = rows.filter((row) => row.isActive).length;
  const inactiveCount = rows.length - activeCount;
  const needle = query.trim().toLowerCase();
  const visible = rows.filter((row) => {
    const matchesStatus =
      !status || (status === 'true' ? row.isActive : !row.isActive);
    const matchesQuery =
      !needle || `${row.name} ${row.subject}`.toLowerCase().includes(needle);
    return matchesStatus && matchesQuery;
  });

  const columns = useMemo(
    () => [
      emailTemplateColumn.display({
        id: 'index',
        header: '#',
        meta: { label: '#' },
        enableHiding: false,
        cell: ({ row }) => row.index + 1,
      }),
      emailTemplateColumn.accessor('name', {
        header: 'Name',
        meta: { label: 'Name' },
        enableHiding: false,
        cell: ({ getValue }) => <span className="font-medium">{getValue()}</span>,
      }),
      emailTemplateColumn.accessor('subject', {
        header: 'Subject',
        meta: { label: 'Subject' },
        cell: ({ getValue }) => (
          <span className="text-muted-foreground">{getValue() || '—'}</span>
        ),
      }),
      emailTemplateColumn.accessor('isActive', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => (
          <span
            className={cn(
              'rounded-full px-2 py-0.5 text-xs font-medium',
              getValue() ? 'bg-success/12 text-success' : 'bg-muted text-muted-foreground',
            )}
          >
            {getValue() ? 'Active' : 'Inactive'}
          </span>
        ),
      }),
      emailTemplateColumn.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { label: 'Actions', headerClassName: 'text-right', cellClassName: 'text-right' },
        cell: ({ row: { original } }) => (
          <TableRowIconActions
            onView={() => void openForm(original.id)}
            onEdit={() => void openForm(original.id)}
            deleteDisabled={remove.isPending}
            onDelete={() => {
              if (window.confirm('Delete this email template?')) remove.mutate(original.id);
            }}
          />
        ),
      }),
    ],
    [remove.isPending],
  );

  return (
    <LifecycleOpsShell
      title="Email Templates"
      description="Configure Email Look (header, details, footer) like Payslip Look, then manage named message templates."
      actions={
        <Button
          type="button"
          onClick={() => setForm({ name: '', subject: '', body: '', isActive: true })}
        >
          <Plus className="size-4" />
          Add template
        </Button>
      }
    >
      <EmailLookEditor />

      <div className="grid gap-3 sm:grid-cols-3">
        <TemplateKpi label="Total Templates" value={String(rows.length)} note="All email templates" icon={Mail} tone="info" />
        <TemplateKpi label="Active" value={String(activeCount)} note="Ready to send" icon={CheckCircle2} tone="success" />
        <TemplateKpi label="Inactive" value={String(inactiveCount)} note="Disabled templates" icon={XCircle} tone="neutral" />
      </div>

      {list.isError ? <PageNotice tone="danger">{getErrorMessage(list.error)}</PageNotice> : null}

      <section className="space-y-3 rounded-2xl border bg-card p-4 sm:p-5">
        {list.isLoading ? (
          <LoadingState variant="rows" />
        ) : (
          <DataTable
            columns={columns}
            data={visible}
            getRowId={(row) => row.id}
            empty={
              <EmptyState
                title="No email templates"
                description="Add a template to use in notification rules."
              />
            }
            toolbar={(table) => (
              <DataTableToolbar
                table={table}
                search={
                  <SearchInput
                    key={searchKey}
                    onSearch={setQuery}
                    placeholder="Search name or subject"
                  />
                }
                filters={
                  <FilterPanel
                    activeCount={status ? 1 : 0}
                    onReset={() => {
                      setStatus(undefined);
                      setQuery('');
                      setSearchKey((key) => key + 1);
                    }}
                  >
                    <FilterSelect
                      label="Status"
                      value={status}
                      options={STATUS_OPTIONS}
                      onChange={setStatus}
                    />
                  </FilterPanel>
                }
              />
            )}
          />
        )}
      </section>

      <Dialog open={Boolean(form)} onOpenChange={(open) => !open && setForm(null)}>
        <DialogContent className="max-h-[92vh] w-[min(72rem,calc(100%-1.5rem))] overflow-y-auto sm:max-w-[72rem]">
          <DialogHeader>
            <DialogTitle>{form?.id ? 'Edit email template' : 'Add email template'}</DialogTitle>
            <p className="text-sm text-muted-foreground">
              Message body fills the Details area. Header and footer come from Email Look settings above.
            </p>
          </DialogHeader>
          {form ? (
            <div className="grid gap-5 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
              <div className="grid gap-3 self-start">
                <Field label="Name *">
                  <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </Field>
                <Field label="Subject *">
                  <Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
                </Field>
                <Field label="Message body *">
                  <Textarea
                    value={form.body}
                    onChange={(e) => setForm({ ...form, body: e.target.value })}
                    rows={12}
                    placeholder="Write the email message. Use {{placeholders}} such as {{EmployeeName}}."
                  />
                </Field>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={form.isActive}
                    onCheckedChange={(checked) => setForm({ ...form, isActive: checked === true })}
                  />
                  Active
                </label>
              </div>
              <div className="min-w-0 space-y-2">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Live preview</p>
                <AetramEmailPreview
                  bodyHtml={form.body}
                  look={
                    emailLook.data
                      ? {
                          brand: emailLook.data.brand,
                          logoSrc: emailLook.data.logoBase64,
                          supportUrl: emailLook.data.supportUrl,
                          supportLabel: emailLook.data.supportLabel,
                          noteText: emailLook.data.noteText,
                          footerTitle: emailLook.data.footerTitle,
                          facebookUrl: emailLook.data.facebookUrl,
                          instagramUrl: emailLook.data.instagramUrl,
                          xUrl: emailLook.data.xUrl,
                          linkedInUrl: emailLook.data.linkedInUrl,
                        }
                      : undefined
                  }
                />
              </div>
            </div>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setForm(null)}>
              Cancel
            </Button>
            <Button type="button" disabled={save.isPending} onClick={() => save.mutate()}>
              {save.isPending ? 'Saving…' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </LifecycleOpsShell>
  );
}

function TemplateKpi({
  label,
  value,
  note,
  icon,
  tone,
}: {
  label: string;
  value: string;
  note: string;
  icon: typeof FileText;
  tone: AccentTone;
}) {
  return <MetricCard label={label} value={value} note={note} tone={tone} icon={icon} />;
}

type RuleForm = {
  id?: string;
  name: string;
  delivery: 'Event' | 'Scheduled';
  triggerCode: string;
  runAt: string;
  emailTemplateId: string;
  isActive: boolean;
  recipients: Recipient[];
  pendingType: string;
  pendingTarget: string;
};

function blankRule(): RuleForm {
  return {
    name: '',
    delivery: 'Event',
    triggerCode: '',
    runAt: '09:00',
    emailTemplateId: '',
    isActive: true,
    recipients: [],
    pendingType: 'Self',
    pendingTarget: '',
  };
}

const EVENT_RECIPIENT_TYPES = [
  { value: 'Self', label: 'Self' },
  { value: 'ReportingManager', label: 'Reporting Manager' },
  { value: 'Employee', label: 'Specific Employee' },
  { value: 'Role', label: 'Role' },
  { value: 'Department', label: 'Department' },
  { value: 'Designation', label: 'Designation' },
  { value: 'Organization', label: 'Organization' },
];

const SCHEDULED_RECIPIENT_TYPES = EVENT_RECIPIENT_TYPES.filter(
  (item) => !['Self', 'ReportingManager'].includes(item.value),
);

export function NotificationRulesPage() {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState({ searchTerm: '', type: '', status: '' });
  const [applied, setApplied] = useState({ ...draft, pageNumber: 1, pageSize: 100 });
  const [form, setForm] = useState<RuleForm | null>(null);
  const [testOpen, setTestOpen] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const lookups = useQuery({ queryKey: [...workspaceKeys.system, 'lookups'], queryFn: systemApi.lookups });
  const list = useQuery({
    queryKey: workspaceKeys.rules(applied),
    queryFn: () => systemApi.rules(applied),
  });
  const data = lookups.data;

  const save = useMutation({
    mutationFn: () => {
      if (!form) throw new Error('Rule is required.');
      if (!form.name.trim() || !form.emailTemplateId) throw new Error('Name and template are required.');
      if (form.delivery === 'Event' && !form.triggerCode) throw new Error('Event trigger is required.');
      const triggerCode = form.delivery === 'Scheduled' ? 'ScheduledDailyEmail' : form.triggerCode;
      return systemApi.saveRule(form.id, {
        name: form.name,
        triggerCode,
        emailTemplateId: form.emailTemplateId,
        runAtLocalTime: form.delivery === 'Scheduled' ? form.runAt : null,
        isActive: form.isActive,
        recipients: form.recipients.map((item) => ({
          type: item.type,
          targetId: item.targetId ?? null,
          targetName: item.targetName ?? null,
        })),
      });
    },
    onSuccess: async () => {
      notify.success('Rule saved');
      setForm(null);
      await queryClient.invalidateQueries({ queryKey: workspaceKeys.system });
    },
    onError: (error) => notify.error(error, 'Save failed'),
  });

  const remove = useMutation({
    mutationFn: systemApi.deleteRule,
    onSuccess: async () => {
      notify.success('Rule deleted');
      await queryClient.invalidateQueries({ queryKey: workspaceKeys.system });
    },
    onError: (error) => notify.error(error, 'Delete failed'),
  });

  const send = useMutation({
    mutationFn: (id: string) => systemApi.sendNow(id),
    onSuccess: () => notify.success('Send recorded. Mail delivery is not configured on this server.'),
    onError: (error) => notify.error(error, 'Send failed'),
  });

  const test = useMutation({
    mutationFn: () => systemApi.testEmail(testEmail),
    onSuccess: () => {
      notify.success('Test email was recorded. Mail delivery is not configured on this server.');
      setTestOpen(false);
      setTestEmail('');
    },
    onError: (error) => notify.error(error, 'Test failed'),
  });

  const rows = list.data?.items ?? [];
  const eventTriggers = (data?.triggers ?? [])
    .filter((item) => item.code !== 'ScheduledDailyEmail')
    .map((item) => ({ id: item.code, name: `${item.category} — ${item.name}` }));
  const templates = data?.templates ?? [];
  const recipientTypes = form?.delivery === 'Scheduled' ? SCHEDULED_RECIPIENT_TYPES : EVENT_RECIPIENT_TYPES;

  async function openEdit(id: string) {
    try {
      const row = await systemApi.rule(id);
      const scheduled = row.triggerCode === 'ScheduledDailyEmail';
      setForm({
        id: row.id,
        name: row.name,
        delivery: scheduled ? 'Scheduled' : 'Event',
        triggerCode: scheduled ? '' : row.triggerCode,
        runAt: row.runAtLocalTime ?? '09:00',
        emailTemplateId: row.emailTemplateId,
        isActive: row.isActive,
        recipients: row.recipients,
        pendingType: scheduled ? 'Employee' : 'Self',
        pendingTarget: '',
      });
    } catch (error) {
      notify.error(error, 'Could not load rule');
    }
  }

  function addRecipient() {
    if (!form || !data) return;
    const type = form.pendingType;
    if (type === 'Self' || type === 'ReportingManager') {
      if (form.recipients.some((item) => item.type === type)) return;
      setForm({
        ...form,
        recipients: [
          ...form.recipients,
          { type, targetName: type === 'Self' ? 'Employee (self)' : 'Reporting Manager' },
        ],
      });
      return;
    }
    const options = targetOptions(type, data);
    const match = options.find((item) => item.id === form.pendingTarget);
    if (!match) {
      notify.error(new Error('Select a recipient target.'), 'Recipient');
      return;
    }
    if (form.recipients.some((item) => item.type === type && item.targetId === match.id)) return;
    setForm({
      ...form,
      recipients: [...form.recipients, { type, targetId: match.id, targetName: match.name }],
      pendingTarget: '',
    });
  }

  return (
    <LifecycleOpsShell
      title="Notification rules"
      description="Send a template when an event happens, or on a daily schedule."
      actions={
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={() => setTestOpen(true)}>
            Send test email
          </Button>
          <Button type="button" onClick={() => setForm(blankRule())}>
            Add rule
          </Button>
        </div>
      }
    >
      <FilterRow>
        <Field label="Search">
          <Input
            placeholder="Name or trigger"
            value={draft.searchTerm}
            onChange={(e) => setDraft({ ...draft, searchTerm: e.target.value })}
          />
        </Field>
        <Field label="Type">
          <Select
            value={draft.type || '__all'}
            onValueChange={(type) => setDraft({ ...draft, type: type === '__all' ? '' : type })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all">All</SelectItem>
              <SelectItem value="Event">Event</SelectItem>
              <SelectItem value="Scheduled">Scheduled</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <StatusFilter value={draft.status} onChange={(status) => setDraft({ ...draft, status })} />
        <ApplyButton onClick={() => setApplied({ ...draft, pageNumber: 1, pageSize: 100 })} />
      </FilterRow>
      {list.isLoading ? <LoadingState variant="rows" /> : null}
      {rows.length === 0 && !list.isLoading ? <EmptyState title="No notification rules found." /> : null}
      {rows.length > 0 ? (
        <ul className="divide-y rounded-lg border">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div>
                <p className="font-medium">{row.name}</p>
                <p className="text-sm text-muted-foreground">
                  {row.triggerCode === 'ScheduledDailyEmail' ? 'Scheduled' : 'Event'} ·{' '}
                  {row.runAtLocalTime ? `${row.triggerLabel} · ${row.runAtLocalTime}` : row.triggerLabel} ·{' '}
                  {row.emailTemplateName || 'No template'} · {row.recipientCount} recipient(s)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge
                  label={row.isActive ? 'Active' : 'Inactive'}
                  tone={row.isActive ? 'success' : 'neutral'}
                />
                {row.triggerCode === 'ScheduledDailyEmail' && row.isActive ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={send.isPending}
                    onClick={() => send.mutate(row.id)}
                  >
                    Send now
                  </Button>
                ) : null}
                <TableRowIconActions
                  onView={() => openEdit(row.id)}
                  onEdit={() => openEdit(row.id)}
                  onDelete={() => {
                    if (window.confirm('Delete this rule and its recipients?')) remove.mutate(row.id);
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      <FormDialog
        open={Boolean(form)}
        title={form?.id ? 'Edit rule' : 'Add rule'}
        wide
        onClose={() => setForm(null)}
        pending={save.isPending}
        onSave={() => save.mutate()}
      >
        {form ? (
          <div className="grid gap-3">
            <Field label="Name *">
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Delivery">
                <Select
                  value={form.delivery}
                  onValueChange={(delivery) =>
                    setForm({
                      ...form,
                      delivery: delivery === 'Scheduled' ? 'Scheduled' : 'Event',
                      triggerCode: '',
                      pendingType: delivery === 'Scheduled' ? 'Employee' : 'Self',
                      pendingTarget: '',
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Event">Event</SelectItem>
                    <SelectItem value="Scheduled">Scheduled</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              {form.delivery === 'Event' ? (
                <Field label="Event trigger *">
                  <Select
                    value={form.triggerCode || '__none'}
                    onValueChange={(triggerCode) =>
                      setForm({ ...form, triggerCode: triggerCode === '__none' ? '' : triggerCode })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select event trigger…" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none">Select event trigger…</SelectItem>
                      {eventTriggers.map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          {item.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              ) : (
                <Field label="Daily time *">
                  <Input type="time" value={form.runAt} onChange={(e) => setForm({ ...form, runAt: e.target.value })} />
                </Field>
              )}
            </div>
            <Field label="Template *">
              <Select
                value={form.emailTemplateId || '__none'}
                onValueChange={(emailTemplateId) =>
                  setForm({ ...form, emailTemplateId: emailTemplateId === '__none' ? '' : emailTemplateId })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select template..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">Select template...</SelectItem>
                  {templates.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <Field label="Recipient type">
                <Select
                  value={form.pendingType}
                  onValueChange={(pendingType) => setForm({ ...form, pendingType, pendingTarget: '' })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {recipientTypes.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              {['Employee', 'Role', 'Department', 'Designation', 'Organization'].includes(form.pendingType) ? (
                <Field label="Target">
                  <Select
                    value={form.pendingTarget || '__none'}
                    onValueChange={(pendingTarget) =>
                      setForm({ ...form, pendingTarget: pendingTarget === '__none' ? '' : pendingTarget })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none">Select</SelectItem>
                      {data
                        ? targetOptions(form.pendingType, data).map((item) => (
                            <SelectItem key={item.id} value={item.id}>
                              {item.name}
                            </SelectItem>
                          ))
                        : null}
                    </SelectContent>
                  </Select>
                </Field>
              ) : (
                <div />
              )}
              <div className="flex items-end">
                <Button type="button" variant="outline" onClick={addRecipient}>
                  Add
                </Button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {form.recipients.map((item, index) => (
                <Button
                  key={`${item.type}-${item.targetId ?? index}`}
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setForm({ ...form, recipients: form.recipients.filter((_, itemIndex) => itemIndex !== index) })
                  }
                >
                  {labelOf(item)} ×
                </Button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={form.isActive}
                onCheckedChange={(checked) => setForm({ ...form, isActive: checked === true })}
              />
              Active
            </label>
          </div>
        ) : null}
      </FormDialog>

      <FormDialog
        open={testOpen}
        title="Send test email"
        onClose={() => setTestOpen(false)}
        pending={test.isPending}
        onSave={() => test.mutate()}
        saveLabel="Send"
      >
        <Field label="Email">
          <Input
            type="email"
            placeholder="name@example.com"
            value={testEmail}
            onChange={(e) => setTestEmail(e.target.value)}
          />
        </Field>
      </FormDialog>
    </LifecycleOpsShell>
  );
}

function targetOptions(type: string, data: SystemLookups) {
  if (type === 'Employee') return data.employees.map((item) => ({ id: item.id, name: item.name }));
  if (type === 'Role') return data.roles.map((item) => ({ id: item.id, name: item.name }));
  if (type === 'Department') return data.departments.map((item) => ({ id: item.id, name: item.name }));
  if (type === 'Designation') return (data.designations ?? []).map((item) => ({ id: item.id, name: item.name }));
  if (type === 'Organization') return (data.organizations ?? []).map((item) => ({ id: item.id, name: item.name }));
  return [];
}

function labelOf(item: Recipient) {
  if (item.type === 'Self') return 'Self';
  if (item.type === 'ReportingManager') return 'Reporting Manager';
  return `${item.type}: ${item.targetName || item.targetId || ''}`;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

function FilterRow({ children }: { children: ReactNode }) {
  return <div className="mb-4 grid gap-3 md:grid-cols-4">{children}</div>;
}

function ApplyButton({ onClick }: { onClick: () => void }) {
  return (
    <div className="flex items-end">
      <Button type="button" onClick={onClick}>
        Apply
      </Button>
    </div>
  );
}

function StatusFilter({ value, onChange }: { value: string; onChange: (status: string) => void }) {
  return (
    <Field label="Status">
      <Select value={value || '__all'} onValueChange={(status) => onChange(status === '__all' ? '' : status)}>
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__all">All statuses</SelectItem>
          <SelectItem value="true">Active</SelectItem>
          <SelectItem value="false">Inactive</SelectItem>
        </SelectContent>
      </Select>
    </Field>
  );
}

function FormDialog({
  open,
  title,
  onClose,
  onSave,
  pending,
  children,
  wide,
  saveLabel = 'Save',
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  onSave: () => void;
  pending: boolean;
  children: ReactNode;
  wide?: boolean;
  saveLabel?: string;
}) {
  return (
    <CompactFormSheet
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={title}
      width={wide ? '2xl' : 'lg'}
      className={wide ? 'sm:max-w-3xl' : undefined}
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" disabled={pending} onClick={onSave}>
            {pending ? 'Saving…' : saveLabel}
          </Button>
        </>
      }
    >
      {children}
    </CompactFormSheet>
  );
}
