import { createColumnHelper } from '@tanstack/react-table';
import { Building2, Coins, MapPin, Plus, Users } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterPanel } from '@/components/common/FilterPanel';
import { FilterSelect } from '@/components/common/FilterSelect';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { CompactFormSheet } from '@/components/common/CompactFormSheet';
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
import { Textarea } from '@/components/ui/textarea';
import { notify } from '@/services/notification/toast.service';
import type { Option } from '@/types/common/common.types';

import { StructureChart, type StructureNode } from '../components/StructureChart';
import { SuperAdminScreen } from '../components/SuperAdminScreen';
import { SuperAdminStat } from '../components/SuperAdminStat';

interface Company {
  name: string;
  country: string;
  currency: string;
  statutory: string;
  staff: number;
  status: 'Active' | 'Setup';
}

const INITIAL: Company[] = [];

interface Location {
  company: string;
  name: string;
  departments: string[];
}

const LOCATIONS: Location[] = [];

const SEPARATOR = ' › ';
const nodeId = (...parts: string[]) => parts.join(SEPARATOR);

function structureOf(companies: readonly Company[], locations: readonly Location[]): StructureNode {
  return {
    id: 'group',
    name: 'Aetram Group',
    detail: `Holding · ${companies.length} companies`,
    kind: 'group',
    children: companies.map((company) => ({
      id: nodeId(company.name),
      name: company.name,
      detail: `${company.country} · ${company.staff} staff`,
      kind: 'company',
      children: locations
        .filter((location) => location.company === company.name)
        .map((location) => ({
          id: nodeId(company.name, location.name),
          name: location.name,
          detail:
            location.departments.length > 0
              ? `${location.departments.length} department${location.departments.length === 1 ? '' : 's'}`
              : 'New location',
          kind: 'location',
          children: location.departments.map((department) => ({
            id: nodeId(company.name, location.name, department),
            name: department,
            detail: location.name,
            kind: 'department',
            children: [],
          })),
        })),
    })),
  };
}

const STATUS_OPTIONS: Option[] = [
  { value: 'Active', label: 'Active' },
  { value: 'Setup', label: 'Setup' },
];

const COUNTRY_OPTIONS = ['India', 'UAE', 'Singapore', 'UK'] as const;

const DEFAULT_CURRENCY: Record<(typeof COUNTRY_OPTIONS)[number], string> = {
  India: 'INR',
  UAE: 'AED',
  Singapore: 'SGD',
  UK: 'GBP',
};

const STATUTORY_HINTS: Record<(typeof COUNTRY_OPTIONS)[number], string> = {
  India: 'PF, ESI, PT, TDS',
  UAE: 'WPS, gratuity (EOSB)',
  Singapore: 'CPF, SDL',
  UK: 'PAYE, NI, pension',
};

interface CompanyForm {
  name: string;
  country: (typeof COUNTRY_OPTIONS)[number];
  currency: string;
  statutory: string;
  staff: string;
  status: Company['status'];
}

const EMPTY_COMPANY_FORM: CompanyForm = {
  name: '',
  country: 'India',
  currency: 'INR',
  statutory: '',
  staff: '0',
  status: 'Setup',
};

function optionsOf(companies: readonly Company[], key: 'country' | 'currency'): Option[] {
  return [...new Set(companies.map((company) => company[key]))].map((value) => ({
    value,
    label: value,
  }));
}

const column = createColumnHelper<Company>();

const COLUMNS = [
  column.accessor('name', {
    header: 'Company',
    cell: ({ row }) => (
      <span className="flex min-w-0 items-center gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Building2 className="size-4" aria-hidden />
        </span>
        <span className="truncate font-medium">{row.original.name}</span>
      </span>
    ),
  }),
  column.accessor('country', { header: 'Country' }),
  column.accessor('currency', { header: 'Currency' }),
  column.accessor('statutory', {
    header: 'Statutory',
    meta: { cellClassName: 'text-muted-foreground', gridStacked: true },
  }),
  column.accessor('staff', {
    header: 'Staff',
    meta: { cellClassName: 'tabular-nums' },
  }),
  column.accessor('status', {
    header: 'Status',
    cell: ({ getValue }) =>
      getValue() === 'Setup' ? (
        <StatusBadge label="Setup 80%" tone="warning" />
      ) : (
        <StatusBadge label="Active" tone="success" />
      ),
  }),
];

/** SA-2 Companies & locations. */
export default function EntitiesAndLocations() {
  const [companies, setCompanies] = useState(INITIAL);
  const [locations, setLocations] = useState(LOCATIONS);
  const [addingLocation, setAddingLocation] = useState(false);
  const [companyModalOpen, setCompanyModalOpen] = useState(false);
  const [companyForm, setCompanyForm] = useState<CompanyForm>(EMPTY_COMPANY_FORM);
  const [locationName, setLocationName] = useState('');
  const [parent, setParent] = useState(INITIAL[0]?.name ?? '');
  const [addedId, setAddedId] = useState<string>();
  const structure = useMemo(() => structureOf(companies, locations), [companies, locations]);

  const moveInStructure = (node: StructureNode, target: StructureNode) => {
    if (node.kind === 'location' && target.kind === 'company') {
      const [from = '', place = ''] = node.id.split(SEPARATOR);
      if (locations.some((item) => item.company === target.name && item.name === place)) {
        notify.warning(`${target.name} already has ${place}`);
        return undefined;
      }
      setLocations((current) =>
        current.map((item) =>
          item.company === from && item.name === place ? { ...item, company: target.name } : item,
        ),
      );
      notify.info(`${place} moved to ${target.name}`, 'Kept for this session.');
      return nodeId(target.name, place);
    }
    if (node.kind === 'department' && target.kind === 'location') {
      const [company = '', place = '', department = ''] = node.id.split(SEPARATOR);
      const [toCompany = '', toPlace = ''] = target.id.split(SEPARATOR);
      const destination = locations.find(
        (item) => item.company === toCompany && item.name === toPlace,
      );
      if (destination?.departments.includes(department)) {
        notify.warning(`${toPlace} already has ${department}`);
        return undefined;
      }
      setLocations((current) =>
        current.map((item) => {
          if (item.company === company && item.name === place) {
            return { ...item, departments: item.departments.filter((name) => name !== department) };
          }
          if (item.company === toCompany && item.name === toPlace) {
            return { ...item, departments: [...item.departments, department] };
          }
          return item;
        }),
      );
      notify.info(`${department} moved to ${toPlace}`, `${toCompany} · kept for this session.`);
      return nodeId(toCompany, toPlace, department);
    }
    return undefined;
  };
  const [query, setQuery] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [country, setCountry] = useState<string>();
  const [currency, setCurrency] = useState<string>();
  const [status, setStatus] = useState<string>();
  const needle = query.trim().toLowerCase();
  const visible = companies.filter((company) => {
    if (country && company.country !== country) return false;
    if (currency && company.currency !== currency) return false;
    if (status && company.status !== status) return false;
    return `${company.name} ${company.country} ${company.currency} ${company.statutory}`
      .toLowerCase()
      .includes(needle);
  });

  const staff = companies.reduce((sum, company) => sum + company.staff, 0);
  const currencies = new Set(companies.map((company) => company.currency)).size;

  function openCompanyModal() {
    setCompanyForm({
      ...EMPTY_COMPANY_FORM,
      statutory: STATUTORY_HINTS[EMPTY_COMPANY_FORM.country],
    });
    setCompanyModalOpen(true);
  }

  function closeCompanyModal(open: boolean) {
    if (!open) {
      setCompanyForm(EMPTY_COMPANY_FORM);
      setCompanyModalOpen(false);
    }
  }

  function saveCompany() {
    const trimmed = companyForm.name.trim();
    if (!trimmed) {
      notify.warning('Enter a company name');
      return;
    }
    if (companies.some((company) => company.name.toLowerCase() === trimmed.toLowerCase())) {
      notify.warning('A company with this name already exists');
      return;
    }
    const staff = Number.parseInt(companyForm.staff, 10);
    setCompanies((current) => [
      ...current,
      {
        name: trimmed,
        country: companyForm.country,
        currency: companyForm.currency.trim() || DEFAULT_CURRENCY[companyForm.country],
        statutory: companyForm.statutory.trim() || 'To be confirmed',
        staff: Number.isFinite(staff) && staff >= 0 ? staff : 0,
        status: companyForm.status,
      },
    ]);
    setAddedId(nodeId(trimmed));
    notify.success(`${trimmed} added`, 'Complete statutory setup before first payroll run.');
    setCompanyModalOpen(false);
    setCompanyForm(EMPTY_COMPANY_FORM);
  }

  function saveLocation() {
    const trimmed = locationName.trim();
    if (!trimmed) {
      notify.warning('Enter a location name');
      return;
    }
    setLocations((current) => [...current, { company: parent, name: trimmed, departments: [] }]);
    setAddedId(nodeId(parent, trimmed));
    notify.success(`${trimmed} added under ${parent}`);
    setLocationName('');
    setAddingLocation(false);
  }

  function patchCompanyForm(patch: Partial<CompanyForm>) {
    setCompanyForm((current) => {
      const next = { ...current, ...patch };
      if (patch.country && !patch.currency) {
        next.currency = DEFAULT_CURRENCY[patch.country];
        if (!current.statutory.trim() || current.statutory === STATUTORY_HINTS[current.country]) {
          next.statutory = STATUTORY_HINTS[patch.country];
        }
      }
      return next;
    });
  }

  return (
    <SuperAdminScreen
      title="Companies & locations"
      description="The legal structure behind payroll, statutory rules and reporting. Each company has its own currency and compliance calendar."
      actions={
        <>
          <Button type="button" variant="outline" onClick={() => setAddingLocation(true)}>
            <Plus />
            Add location
          </Button>
          <Button type="button" onClick={openCompanyModal}>
            <Building2 />
            Add company
          </Button>
        </>
      }
    >
      {addingLocation && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-3">
          <Input
            value={locationName}
            onChange={(event) => setLocationName(event.target.value)}
            placeholder="Location name"
            className="max-w-sm"
            aria-label="Location name"
          />
          <Select value={parent} onValueChange={setParent}>
            <SelectTrigger className="w-64" aria-label="Company">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {companies.map((company) => (
                <SelectItem key={company.name} value={company.name}>
                  {company.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button type="button" onClick={saveLocation}>
            Save
          </Button>
          <Button type="button" variant="ghost" onClick={() => setAddingLocation(false)}>
            Cancel
          </Button>
        </div>
      )}

      <CompactFormSheet
        open={companyModalOpen}
        onOpenChange={closeCompanyModal}
        title="Add company"
        description="Legal entity for payroll, statutory filings and reporting. You can add locations after save."
        width="lg"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => closeCompanyModal(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={saveCompany}>
              Add company
            </Button>
          </>
        }
      >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="company-name">Company name</Label>
              <Input
                id="company-name"
                value={companyForm.name}
                onChange={(event) => patchCompanyForm({ name: event.target.value })}
                placeholder="Aetram Example Pvt Ltd"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="company-country">Country</Label>
              <Select
                value={companyForm.country}
                onValueChange={(value) =>
                  patchCompanyForm({ country: value as CompanyForm['country'] })
                }
              >
                <SelectTrigger id="company-country">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {COUNTRY_OPTIONS.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="company-currency">Payroll currency</Label>
              <Input
                id="company-currency"
                value={companyForm.currency}
                onChange={(event) => patchCompanyForm({ currency: event.target.value.toUpperCase() })}
                placeholder="INR"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="company-statutory">Statutory compliance</Label>
              <Textarea
                id="company-statutory"
                value={companyForm.statutory}
                onChange={(event) => patchCompanyForm({ statutory: event.target.value })}
                placeholder={STATUTORY_HINTS[companyForm.country]}
                rows={2}
                className="min-h-0 resize-none"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="company-staff">Employees (optional)</Label>
              <Input
                id="company-staff"
                type="number"
                min={0}
                value={companyForm.staff}
                onChange={(event) => patchCompanyForm({ staff: event.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="company-status">Status</Label>
              <Select
                value={companyForm.status}
                onValueChange={(value) =>
                  patchCompanyForm({ status: value as Company['status'] })
                }
              >
                <SelectTrigger id="company-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
      </CompactFormSheet>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SuperAdminStat
          label="Companies"
          value={String(companies.length)}
          footnote="4 countries"
          icon={Building2}
        />
        <SuperAdminStat
          label="Locations"
          value={String(locations.length)}
          footnote="3 with geofence punch"
          icon={MapPin}
          tone="violet"
        />
        <SuperAdminStat
          label="Currencies"
          value={String(currencies)}
          footnote="INR, AED, SGD, GBP"
          icon={Coins}
          tone="success"
        />
        <SuperAdminStat
          label="Employees"
          value={String(staff)}
          footnote="All companies"
          icon={Users}
          tone="info"
        />
      </div>
      <DataTable
        columns={COLUMNS}
        data={visible}
        getRowId={(row) => row.name}
        empty={
          <EmptyState
            title="No companies match these filters."
            description="Try another country, currency, status or search."
          />
        }
        toolbar={(table) => (
          <DataTableToolbar
            table={table}
            search={
              <SearchInput key={searchKey} onSearch={setQuery} placeholder="Search companies" />
            }
            filters={
              <FilterPanel
                activeCount={[country, currency, status].filter(Boolean).length}
                onReset={() => {
                  setCountry(undefined);
                  setCurrency(undefined);
                  setStatus(undefined);
                  setQuery('');
                  setSearchKey((key) => key + 1);
                }}
              >
                <FilterSelect
                  label="Countries"
                  value={country}
                  options={optionsOf(companies, 'country')}
                  onChange={setCountry}
                />
                <FilterSelect
                  label="Currencies"
                  value={currency}
                  options={optionsOf(companies, 'currency')}
                  onChange={setCurrency}
                />
                <FilterSelect
                  label="Statuses"
                  value={status}
                  options={STATUS_OPTIONS}
                  onChange={setStatus}
                />
              </FilterPanel>
            }
          />
        )}
      />
      <StructureChart
        root={structure}
        highlightedId={addedId}
        description="Group → company → location → department · drag a location to another company, or a department to another location"
        onMove={moveInStructure}
      />
    </SuperAdminScreen>
  );
}
