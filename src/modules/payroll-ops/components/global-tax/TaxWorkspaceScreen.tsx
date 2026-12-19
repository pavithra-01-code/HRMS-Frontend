import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import { Copy, Eye, Filter, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';

import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchInput } from '@/components/common/SearchInput';
import { StatGrid } from '@/components/common/StatGrid';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { Badge } from '@/components/ui/badge';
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
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  globalTaxWorkspaceApi,
  globalTaxWorkspaceKeys,
  type TaxConfigRecord,
  type TaxConfigWrite,
  type TaxRuleVersion,
} from '@/services/hrms/globalTaxWorkspace';
import { notify } from '@/services/notification/toast.service';
import { useUiStore } from '@/stores/ui/ui.store';
import { cn } from '@/utils/cn';

import { GovernmentUpdatesExtras } from './GovernmentUpdatesExtras';
import { TaxVersionWorkflowPanel } from './TaxVersionWorkflowPanel';
import { TaxWorkspaceDetailFields } from './TaxWorkspaceDetailFields';
import { defaultPayload, SCREEN_FIELDS } from './taxWorkspaceScreenSchemas';
import { buildSummaryCards, SCREEN_TABLE_COLUMNS } from './taxWorkspaceTableConfig';

type Mode = 'create' | 'edit' | 'view';

type Props = {
  screenKey: string;
  title: string;
  description: string;
  addLabel: string;
  /** View-only (Audit Trail). */
  readOnly?: boolean;
  /** Allow create + view, hide edit/delete (Version & Audit). */
  createOnly?: boolean;
  /** Section leaf tabs (Shifts | Holidays pattern) — rendered below KPI cards. */
  sectionTabs?: ReactNode;
};

const column = createColumnHelper<TaxConfigRecord>();

const SEARCH_PLACEHOLDERS: Record<string, string> = {
  CountryRules: 'Search by country, tax system or code...',
  TaxTemplates: 'Search by template name, code or country...',
  GovernmentUpdates: 'Search by title, country, notification no...',
  TaxMapping: 'Search by component, category or treatment...',
  Assignments: 'Search by assignment, entity or template...',
  AuditTrail: 'Search audit events...',
  CountryTaxIdentity: 'Search by country, authority or currency...',
  Applicability: 'Search by rule name or category...',
  TaxableEarnings: 'Search by component, category or treatment...',
  CalculationMethod: 'Search by method name or type...',
  TaxBandsRates: 'Search by band type, year or rate...',
  ReliefsDeclaration: 'Search by relief name, code or type...',
  PayrollFrequency: 'Search by frequency, cycle or basis...',
  ComplianceReporting: 'Search by compliance name, form or authority...',
  VersionAudit: 'Search by version, country or template...',
};

function statusTone(status: string): 'success' | 'warning' | 'neutral' | 'danger' {
  const s = status.toLowerCase();
  if (s === 'active' || s === 'published') return 'success';
  if (s === 'draft' || s === 'in review' || s === 'underreview' || s === 'submitted') return 'warning';
  if (s === 'inactive' || s === 'withdrawn' || s === 'expired') return 'danger';
  return 'neutral';
}

function blankWrite(screenKey: string): TaxConfigWrite {
  return {
    screenKey,
    name: '',
    code: '',
    countryCode: 'IND',
    taxSystemCode: '',
    templateCode: '',
    status: 'Draft',
    versionLabel: 'v1.0',
    effectiveFrom: null,
    effectiveTo: null,
    isSystem: false,
    payload: defaultPayload(screenKey),
  };
}

function fromRecord(row: TaxConfigRecord): TaxConfigWrite {
  return {
    screenKey: row.screenKey,
    name: row.name,
    code: row.code,
    countryCode: row.countryCode,
    taxSystemCode: row.taxSystemCode,
    templateCode: row.templateCode,
    status: row.status,
    versionLabel: row.versionLabel,
    effectiveFrom: row.effectiveFrom,
    effectiveTo: row.effectiveTo,
    isSystem: row.isSystem,
    payload: {
      ...defaultPayload(row.screenKey),
      ...((row.payload as Record<string, unknown>) ?? {}),
    },
  };
}

function drawerTabsFor(screenKey: string): { id: string; label: string }[] {
  if (screenKey === 'GovernmentUpdates') {
    return [
      { id: 'basic', label: 'Basic Details' },
      { id: 'Update Details', label: 'Update Details' },
      { id: 'Impact & Action', label: 'Impact & Action' },
    ];
  }
  if (screenKey === 'CountryTaxIdentity') {
    return [
      { id: 'basic', label: 'Basic Details' },
      { id: 'Identity Details', label: 'Identity Details' },
      { id: 'Additional Info', label: 'Additional Info' },
    ];
  }
  if (screenKey === 'Applicability') {
    return [
      { id: 'basic', label: 'Rule Details' },
      { id: 'Conditions & Scope', label: 'Conditions & Scope' },
    ];
  }
  if (screenKey === 'TaxableEarnings') {
    return [
      { id: 'basic', label: 'Component Details' },
      { id: 'Eligibility & Conditions', label: 'Eligibility & Conditions' },
      { id: 'Advanced', label: 'Advanced' },
    ];
  }
  const sections = [
    ...new Set((SCREEN_FIELDS[screenKey] ?? []).map((f) => f.section ?? 'Details')),
  ];
  if (sections.length === 0) {
    return [
      { id: 'basic', label: 'Basic Details' },
      { id: 'details', label: 'Rule Details' },
    ];
  }
  return [
    { id: 'basic', label: 'Basic Details' },
    ...sections.map((s) => ({ id: s, label: s })),
  ];
}

function payloadOf(row: TaxConfigRecord) {
  return (row.payload as Record<string, unknown>) ?? {};
}

export function TaxWorkspaceScreen({
  screenKey,
  title,
  description,
  addLabel,
  readOnly,
  createOnly,
  sectionTabs,
}: Props) {
  const queryClient = useQueryClient();
  const setTableView = useUiStore((s) => s.setTableView);
  const [search, setSearch] = useState('');
  const [country, setCountry] = useState('all');
  const [status, setStatus] = useState('all');
  const [updateType, setUpdateType] = useState('all');
  const [impact, setImpact] = useState('all');
  const [taxSystem, setTaxSystem] = useState('all');
  const [employeeCategory, setEmployeeCategory] = useState('all');
  const [componentType, setComponentType] = useState('all');
  const [taxTreatment, setTaxTreatment] = useState('all');
  const [taxCategory, setTaxCategory] = useState('all');
  const [page, setPage] = useState(1);
  const [drawer, setDrawer] = useState<{ mode: Mode; id?: string; form: TaxConfigWrite } | null>(
    null,
  );
  const [drawerTab, setDrawerTab] = useState('basic');

  // Reference mockups are table-first; prefer table layout while on these screens.
  useEffect(() => {
    setTableView('table');
  }, [setTableView]);

  const params = useMemo(
    () => ({
      screenKey,
      search: search || undefined,
      countryCode: country === 'all' ? undefined : country,
      status: status === 'all' ? undefined : status,
      taxSystemCode:
        screenKey === 'CountryTaxIdentity' && taxSystem !== 'all' ? taxSystem : undefined,
      page,
      pageSize: 10,
    }),
    [screenKey, search, country, status, taxSystem, page],
  );

  const list = useQuery({
    queryKey: globalTaxWorkspaceKeys.page(screenKey, params),
    queryFn: () => globalTaxWorkspaceApi.list(params),
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: globalTaxWorkspaceKeys.all });
  };

  const save = useMutation({
    mutationFn: async (asDraft?: boolean) => {
      if (!drawer) return;
      const form = asDraft ? { ...drawer.form, status: 'Draft' } : drawer.form;
      if (screenKey === 'VersionAudit' && drawer.mode === 'create') {
        return globalTaxWorkspaceApi.createVersion({
          countryCode: form.countryCode || 'IND',
          templateCode: form.templateCode || form.code || 'DEFAULT',
          versionNumber: form.versionLabel || form.name || 'v1.0',
          taxYear: null,
          effectiveFrom: form.effectiveFrom,
          effectiveTo: form.effectiveTo,
          changeSummary:
            typeof form.payload?.description === 'string' ? form.payload.description : null,
        });
      }
      if (drawer.mode === 'create') return globalTaxWorkspaceApi.create(form);
      if (drawer.id) return globalTaxWorkspaceApi.update(drawer.id, form);
    },
    onSuccess: async (_data, asDraft) => {
      notify.success(
        asDraft ? 'Draft saved' : drawer?.mode === 'create' ? 'Record created' : 'Record updated',
      );
      setDrawer(null);
      await invalidate();
    },
    onError: (err) => notify.error(getErrorMessage(err)),
  });

  const duplicate = useMutation({
    mutationFn: (id: string) => globalTaxWorkspaceApi.duplicate(id),
    onSuccess: async () => {
      notify.success('Duplicated as company draft');
      await invalidate();
    },
    onError: (err) => notify.error(getErrorMessage(err)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => globalTaxWorkspaceApi.remove(id),
    onSuccess: async () => {
      notify.success('Record deleted');
      await invalidate();
    },
    onError: (err) => notify.error(getErrorMessage(err)),
  });

  const rawRows = list.data?.items ?? [];
  const rows = useMemo(() => {
    if (screenKey === 'GovernmentUpdates') {
      return rawRows.filter((r) => {
        const p = payloadOf(r);
        if (updateType !== 'all' && String(p.updateType ?? '') !== updateType) return false;
        if (impact !== 'all' && String(p.impactLevel ?? '') !== impact) return false;
        return true;
      });
    }
    if (screenKey === 'Applicability') {
      return rawRows.filter((r) => {
        const p = payloadOf(r);
        if (employeeCategory !== 'all' && String(p.employeeCategory ?? '') !== employeeCategory)
          return false;
        return true;
      });
    }
    if (screenKey === 'TaxableEarnings') {
      return rawRows.filter((r) => {
        const p = payloadOf(r);
        if (componentType !== 'all' && String(p.componentType ?? '') !== componentType) return false;
        if (taxTreatment !== 'all' && String(p.taxTreatment ?? '') !== taxTreatment) return false;
        if (taxCategory !== 'all' && String(p.taxCategory ?? '') !== taxCategory) return false;
        return true;
      });
    }
    return rawRows;
  }, [
    rawRows,
    screenKey,
    updateType,
    impact,
    employeeCategory,
    componentType,
    taxTreatment,
    taxCategory,
  ]);
  const summary = list.data?.summary ?? {};
  const total = list.data?.total ?? 0;
  const summaryCards = useMemo(
    () => buildSummaryCards(screenKey, rawRows, summary),
    [screenKey, rawRows, summary],
  );
  const screenColumns = SCREEN_TABLE_COLUMNS[screenKey];
  const tabs = drawerTabsFor(screenKey);

  const openDrawer = (mode: Mode, id?: string, form?: TaxConfigWrite) => {
    setDrawerTab('basic');
    setDrawer({
      mode,
      id,
      form: form ?? blankWrite(screenKey),
    });
  };

  const columns = useMemo(() => {
    const actionCol = column.display({
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => {
        const r = row.original;
        const locked =
          r.isSystem || r.status.toLowerCase() === 'published' || readOnly || createOnly;
        return (
          <div className="flex items-center gap-0.5">
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label={`View ${r.name}`}
              onClick={() => openDrawer('view', r.publicId, fromRecord(r))}
            >
              <Eye className="size-4" />
            </Button>
            {!readOnly && !createOnly ? (
              <>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Edit ${r.name}`}
                  disabled={locked}
                  onClick={() => openDrawer('edit', r.publicId, fromRecord(r))}
                >
                  <Pencil className="size-4" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Duplicate ${r.name}`}
                  onClick={() => duplicate.mutate(r.publicId)}
                >
                  <Copy className="size-4" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Delete ${r.name}`}
                  disabled={locked}
                  onClick={() => {
                    if (window.confirm(`Delete "${r.name}"?`)) remove.mutate(r.publicId);
                  }}
                >
                  <Trash2 className="size-4" />
                </Button>
              </>
            ) : null}
          </div>
        );
      },
    });

    const indexCol = column.display({
      id: 'index',
      header: '#',
      cell: ({ row }) => (page - 1) * 10 + row.index + 1,
    });

    const statusCol = column.accessor('status', {
      header: 'Status',
      meta: { label: 'Status' },
      cell: ({ getValue, row }) => (
        <div className="flex flex-wrap items-center gap-1">
          <StatusBadge label={getValue()} tone={statusTone(getValue())} />
          {row.original.isSystem ? <Badge variant="secondary">System</Badge> : null}
        </div>
      ),
    });

    if (screenColumns?.length) {
      return [
        indexCol,
        ...screenColumns.map((col) =>
          column.display({
            id: col.id,
            header: col.header,
            cell: ({ row }) => {
              const text = col.cell(row.original);
              if (col.badge && text !== '—') {
                return (
                  <Badge variant="secondary" className="font-normal">
                    {text}
                  </Badge>
                );
              }
              return <span className="text-sm">{text}</span>;
            },
          }),
        ),
        statusCol,
        actionCol,
      ];
    }

    return [
      indexCol,
      column.accessor('name', {
        header: 'Name',
        meta: { label: 'Name' },
        cell: ({ getValue, row }) => (
          <div>
            <div className="font-medium">{getValue()}</div>
            {row.original.code ? (
              <div className="text-xs text-muted-foreground">{row.original.code}</div>
            ) : null}
          </div>
        ),
      }),
      column.accessor((r) => r.countryCode ?? '—', {
        id: 'country',
        header: 'Country',
        meta: { label: 'Country' },
      }),
      column.accessor((r) => r.taxSystemCode ?? r.templateCode ?? '—', {
        id: 'system',
        header: 'Tax System / Template',
        meta: { label: 'Tax System / Template' },
      }),
      column.accessor((r) => r.versionLabel ?? '—', {
        id: 'version',
        header: 'Version',
        meta: { label: 'Version' },
      }),
      column.accessor((r) => {
        if (!r.effectiveFrom && !r.effectiveTo) return '—';
        return `${r.effectiveFrom ?? '…'} – ${r.effectiveTo ?? '…'}`;
      }, {
        id: 'period',
        header: 'Effective Period',
        meta: { label: 'Effective Period' },
      }),
      statusCol,
      actionCol,
    ];
  }, [page, readOnly, createOnly, duplicate, remove, screenColumns, screenKey]);

  const coverage = useQuery({
    queryKey: [...globalTaxWorkspaceKeys.all, 'mapping-coverage', country],
    queryFn: () =>
      globalTaxWorkspaceApi.mappingCoverage({
        countryCode: country === 'all' ? undefined : country,
      }),
    enabled: screenKey === 'TaxMapping',
  });

  const drawerTitle =
    screenKey === 'GovernmentUpdates'
      ? drawer?.mode === 'view'
        ? 'View Government Update'
        : 'Add / Edit Government Update'
      : screenKey === 'CountryTaxIdentity'
        ? drawer?.mode === 'view'
          ? 'View Country & Tax Identity'
          : 'Add / Edit Country & Tax Identity'
        : screenKey === 'Applicability'
          ? drawer?.mode === 'view'
            ? 'View Applicability Rule'
            : 'Add / Edit Applicability Rule'
          : screenKey === 'TaxableEarnings'
            ? drawer?.mode === 'view'
              ? 'View Taxable Earning'
              : 'Add / Edit Taxable Earning'
            : drawer?.mode === 'create'
              ? `Add / Edit ${title.replace(/s$/, '')}`
              : drawer?.mode === 'view'
                ? `View ${title.replace(/s$/, '')}`
                : `Add / Edit ${title.replace(/s$/, '')}`;

  return (
    <section className="space-y-5">
      {/* Shifts pattern: PageHeader → KPI cards → section tabs → table */}
      <PageHeader
        title={title}
        description={description}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="icon"
              variant="outline"
              aria-label="Refresh"
              onClick={() => void list.refetch()}
            >
              <RefreshCw className={cn('size-4', list.isFetching && 'animate-spin')} />
            </Button>
            {!readOnly ? (
              <Button type="button" onClick={() => openDrawer('create')}>
                <Plus className="size-4" />
                {addLabel}
              </Button>
            ) : null}
          </div>
        }
      />

      <StatGrid className={summaryCards.length > 4 ? 'xl:grid-cols-4' : undefined}>
        {summaryCards.map((card) => (
          <KpiCard
            key={card.key}
            label={card.label}
            value={String(card.value)}
            tone={card.tone ?? 'info'}
          />
        ))}
      </StatGrid>

      {sectionTabs}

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
          getRowId={(row) => row.publicId}
          empty={
            <EmptyState
              title={`No ${title.toLowerCase()} yet`}
              description="Add a record using the button above. Data is stored in the isolated tax schema."
            />
          }
          toolbar={(table) => (
            <DataTableToolbar
              table={table}
              search={
                <div className="flex flex-wrap items-center gap-2">
                  <SearchInput
                    onSearch={(v) => {
                      setSearch(v);
                      setPage(1);
                    }}
                    placeholder={SEARCH_PLACEHOLDERS[screenKey] ?? 'Search by name or code...'}
                  />
                  <Select
                    value={country}
                    onValueChange={(v) => {
                      setCountry(v);
                      setPage(1);
                    }}
                  >
                    <SelectTrigger className="w-[150px]">
                      <SelectValue placeholder="Country" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Countries</SelectItem>
                      <SelectItem value="IND">India</SelectItem>
                      <SelectItem value="USA">United States</SelectItem>
                      <SelectItem value="MUS">Mauritius</SelectItem>
                      <SelectItem value="ARE">UAE</SelectItem>
                      <SelectItem value="GBR">United Kingdom</SelectItem>
                    </SelectContent>
                  </Select>
                  {screenKey === 'GovernmentUpdates' ? (
                    <>
                      <Select
                        value={updateType}
                        onValueChange={(v) => {
                          setUpdateType(v);
                          setPage(1);
                        }}
                      >
                        <SelectTrigger className="w-[170px]">
                          <SelectValue placeholder="Update Type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Types</SelectItem>
                          <SelectItem value="TaxRateChange">Tax Rate Change</SelectItem>
                          <SelectItem value="SlabRevision">Slab Revision</SelectItem>
                          <SelectItem value="WithholdingTable">Withholding Table Update</SelectItem>
                          <SelectItem value="ThresholdChange">Threshold Change</SelectItem>
                          <SelectItem value="ReliefChange">Relief Change</SelectItem>
                          <SelectItem value="Compliance">Compliance / Filing</SelectItem>
                          <SelectItem value="Other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                      <Select
                        value={impact}
                        onValueChange={(v) => {
                          setImpact(v);
                          setPage(1);
                        }}
                      >
                        <SelectTrigger className="w-[140px]">
                          <SelectValue placeholder="Impact" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Impacts</SelectItem>
                          <SelectItem value="High">High</SelectItem>
                          <SelectItem value="Medium">Medium</SelectItem>
                          <SelectItem value="Low">Low</SelectItem>
                        </SelectContent>
                      </Select>
                    </>
                  ) : null}
                  {screenKey === 'CountryTaxIdentity' ? (
                    <Select
                      value={taxSystem}
                      onValueChange={(v) => {
                        setTaxSystem(v);
                        setPage(1);
                      }}
                    >
                      <SelectTrigger className="w-[170px]">
                        <SelectValue placeholder="Tax System" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Tax Systems</SelectItem>
                        <SelectItem value="SALARY_TDS">Salary TDS</SelectItem>
                        <SelectItem value="FEDERAL_WH">Federal Withholding</SelectItem>
                        <SelectItem value="PAYE">PAYE</SelectItem>
                        <SelectItem value="NO_PIT">No Personal Income Tax</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : null}
                  {screenKey === 'Applicability' ? (
                    <Select
                      value={employeeCategory}
                      onValueChange={(v) => {
                        setEmployeeCategory(v);
                        setPage(1);
                      }}
                    >
                      <SelectTrigger className="w-[170px]">
                        <SelectValue placeholder="Employee Category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Categories</SelectItem>
                        <SelectItem value="All Employees">All Employees</SelectItem>
                        <SelectItem value="Executives">Executives</SelectItem>
                        <SelectItem value="Contractors">Contractors</SelectItem>
                        <SelectItem value="Expatriates">Expatriates</SelectItem>
                        <SelectItem value="Part-time">Part-time</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : null}
                  {screenKey === 'TaxableEarnings' ? (
                    <>
                      <Select
                        value={componentType}
                        onValueChange={(v) => {
                          setComponentType(v);
                          setPage(1);
                        }}
                      >
                        <SelectTrigger className="w-[150px]">
                          <SelectValue placeholder="Component Type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Types</SelectItem>
                          <SelectItem value="Earning">Earning</SelectItem>
                          <SelectItem value="Deduction">Deduction</SelectItem>
                          <SelectItem value="Perquisite">Perquisite</SelectItem>
                        </SelectContent>
                      </Select>
                      <Select
                        value={taxTreatment}
                        onValueChange={(v) => {
                          setTaxTreatment(v);
                          setPage(1);
                        }}
                      >
                        <SelectTrigger className="w-[170px]">
                          <SelectValue placeholder="Tax Treatment" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Treatments</SelectItem>
                          <SelectItem value="FullyTaxable">Fully Taxable</SelectItem>
                          <SelectItem value="PartiallyTaxable">Partially Taxable</SelectItem>
                          <SelectItem value="ExemptUpToThreshold">Exempt (Limit)</SelectItem>
                          <SelectItem value="Deductible">Deductible</SelectItem>
                          <SelectItem value="FullyExempt">Fully Exempt</SelectItem>
                        </SelectContent>
                      </Select>
                      <Select
                        value={taxCategory}
                        onValueChange={(v) => {
                          setTaxCategory(v);
                          setPage(1);
                        }}
                      >
                        <SelectTrigger className="w-[180px]">
                          <SelectValue placeholder="Tax Category" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Categories</SelectItem>
                          <SelectItem value="Basic Salary">Basic Salary</SelectItem>
                          <SelectItem value="House Rent Allowance">House Rent Allowance</SelectItem>
                          <SelectItem value="Leave Travel Allowance">Leave Travel Allowance</SelectItem>
                          <SelectItem value="Special Allowance">Special Allowance</SelectItem>
                          <SelectItem value="Bonus">Bonus</SelectItem>
                          <SelectItem value="Provident Fund">Provident Fund</SelectItem>
                          <SelectItem value="Employee State Insurance">
                            Employee State Insurance
                          </SelectItem>
                          <SelectItem value="Professional Tax">Professional Tax</SelectItem>
                        </SelectContent>
                      </Select>
                    </>
                  ) : null}
                  <Select
                    value={status}
                    onValueChange={(v) => {
                      setStatus(v);
                      setPage(1);
                    }}
                  >
                    <SelectTrigger className="w-[140px]">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Published">Published</SelectItem>
                      <SelectItem value="In Review">In Review</SelectItem>
                      <SelectItem value="Draft">Draft</SelectItem>
                      <SelectItem value="Inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button type="button" size="icon" variant="outline" aria-label="More filters">
                    <Filter className="size-4" />
                  </Button>
                </div>
              }
            />
          )}
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <span>
          Showing {rows.length === 0 ? 0 : (page - 1) * 10 + 1}–{(page - 1) * 10 + rows.length} of{' '}
          {(screenKey === 'GovernmentUpdates' && (updateType !== 'all' || impact !== 'all')) ||
          (screenKey === 'Applicability' && employeeCategory !== 'all') ||
          (screenKey === 'TaxableEarnings' &&
            (componentType !== 'all' || taxTreatment !== 'all' || taxCategory !== 'all'))
            ? rows.length
            : total}{' '}
          records
        </span>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page * 10 >= total}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      </div>

      {screenKey === 'GovernmentUpdates' ? <GovernmentUpdatesExtras rows={rawRows} /> : null}

      {screenKey === 'TaxMapping' && coverage.data ? (
        <div className="rounded-xl border bg-card p-4">
          <div className="mb-2 flex flex-wrap items-center gap-3 text-sm">
            <span className="font-medium">Payroll component coverage</span>
            <Badge variant="secondary">{coverage.data.mappedCount} mapped</Badge>
            <Badge variant="outline">{coverage.data.unmappedCount} unmapped</Badge>
          </div>
          {coverage.data.unmappedCount > 0 ? (
            <p className="text-xs text-muted-foreground">
              Unmapped: {coverage.data.unmapped.slice(0, 12).map((c) => c.code).join(', ')}
              {coverage.data.unmappedCount > 12 ? '…' : ''}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              All active payroll components are mapped for this filter.
            </p>
          )}
        </div>
      ) : null}

      <Sheet open={Boolean(drawer)} onOpenChange={(open) => !open && setDrawer(null)}>
        <SheetContent
          side="right"
          className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-lg lg:max-w-xl"
        >
          <SheetHeader className="shrink-0 border-b px-6 py-4">
            <SheetTitle>{drawerTitle}</SheetTitle>
          </SheetHeader>

          {drawer && screenKey === 'VersionAudit' && drawer.mode === 'view' && drawer.id ? (
            <SheetBody className="space-y-4 overflow-y-auto px-6 py-4">
              <VersionWorkflowLoader
                publicId={drawer.id}
                fallback={drawer.form.payload as TaxRuleVersion | null}
                onClose={() => setDrawer(null)}
              />
            </SheetBody>
          ) : drawer ? (
            <Tabs
              value={drawerTab}
              onValueChange={setDrawerTab}
              className="flex min-h-0 flex-1 flex-col gap-0"
            >
              <div className="shrink-0 border-b px-6">
                <TabsList
                  variant="line"
                  className="h-auto w-full justify-start gap-0 overflow-x-auto"
                >
                  {tabs.map((tab) => (
                    <TabsTrigger
                      key={tab.id}
                      value={tab.id}
                      className="rounded-none border-b-2 border-transparent px-3 pb-2.5 text-xs data-[state=active]:border-primary sm:text-sm"
                    >
                      {tab.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </div>

              <SheetBody className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-4">
                <TabsContent value="basic" className="mt-0 space-y-4">
                  <Field
                    label={
                      screenKey === 'Applicability'
                        ? 'Rule Name'
                        : screenKey === 'TaxableEarnings'
                          ? 'Component Name'
                          : 'Name'
                    }
                    required
                  >
                    <Input
                      value={drawer.form.name}
                      disabled={drawer.mode === 'view'}
                      onChange={(e) =>
                        setDrawer({ ...drawer, form: { ...drawer.form, name: e.target.value } })
                      }
                    />
                  </Field>
                  <Field label="Code">
                    <Input
                      value={drawer.form.code ?? ''}
                      disabled={drawer.mode === 'view'}
                      onChange={(e) =>
                        setDrawer({ ...drawer, form: { ...drawer.form, code: e.target.value } })
                      }
                    />
                  </Field>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Country">
                      <Select
                        value={drawer.form.countryCode ?? 'IND'}
                        disabled={drawer.mode === 'view'}
                        onValueChange={(countryCode) =>
                          setDrawer({ ...drawer, form: { ...drawer.form, countryCode } })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="IND">India</SelectItem>
                          <SelectItem value="USA">United States</SelectItem>
                          <SelectItem value="MUS">Mauritius</SelectItem>
                          <SelectItem value="ARE">UAE</SelectItem>
                          <SelectItem value="GBR">United Kingdom</SelectItem>
                        </SelectContent>
                      </Select>
                    </Field>
                    <Field label="Status">
                      <Select
                        value={drawer.form.status}
                        disabled={drawer.mode === 'view'}
                        onValueChange={(statusValue) =>
                          setDrawer({ ...drawer, form: { ...drawer.form, status: statusValue } })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Draft">Draft</SelectItem>
                          {screenKey === 'GovernmentUpdates' ? (
                            <>
                              <SelectItem value="In Review">In Review</SelectItem>
                              <SelectItem value="Published">Published</SelectItem>
                            </>
                          ) : null}
                          <SelectItem value="Active">Active</SelectItem>
                          <SelectItem value="Inactive">Inactive</SelectItem>
                        </SelectContent>
                      </Select>
                    </Field>
                  </div>
                  {screenKey === 'GovernmentUpdates' ? (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field label="Update Type" required>
                        <Select
                          value={String(drawer.form.payload?.updateType ?? '') || undefined}
                          disabled={drawer.mode === 'view'}
                          onValueChange={(v) =>
                            setDrawer({
                              ...drawer,
                              form: {
                                ...drawer.form,
                                payload: { ...(drawer.form.payload as object), updateType: v },
                              },
                            })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select update type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="TaxRateChange">Tax Rate Change</SelectItem>
                            <SelectItem value="SlabRevision">Slab Revision</SelectItem>
                            <SelectItem value="WithholdingTable">Withholding Table Update</SelectItem>
                            <SelectItem value="ThresholdChange">Threshold Change</SelectItem>
                            <SelectItem value="ReliefChange">Relief Change</SelectItem>
                            <SelectItem value="Compliance">Compliance / Filing</SelectItem>
                            <SelectItem value="Other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      </Field>
                      <Field label="Notification / Reference No." required>
                        <Input
                          value={String(drawer.form.payload?.notificationNumber ?? '')}
                          disabled={drawer.mode === 'view'}
                          onChange={(e) =>
                            setDrawer({
                              ...drawer,
                              form: {
                                ...drawer.form,
                                payload: {
                                  ...(drawer.form.payload as object),
                                  notificationNumber: e.target.value,
                                },
                              },
                            })
                          }
                        />
                      </Field>
                    </div>
                  ) : null}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Tax System Code">
                      <Input
                        value={drawer.form.taxSystemCode ?? ''}
                        disabled={drawer.mode === 'view'}
                        onChange={(e) =>
                          setDrawer({
                            ...drawer,
                            form: { ...drawer.form, taxSystemCode: e.target.value },
                          })
                        }
                      />
                    </Field>
                    <Field label="Template Code">
                      <Input
                        value={drawer.form.templateCode ?? ''}
                        disabled={drawer.mode === 'view'}
                        onChange={(e) =>
                          setDrawer({
                            ...drawer,
                            form: { ...drawer.form, templateCode: e.target.value },
                          })
                        }
                      />
                    </Field>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {screenKey === 'GovernmentUpdates' ? (
                      <Field label="Issued Date">
                        <Input
                          type="date"
                          value={String(drawer.form.payload?.issuedDate ?? '')}
                          disabled={drawer.mode === 'view'}
                          onChange={(e) =>
                            setDrawer({
                              ...drawer,
                              form: {
                                ...drawer.form,
                                payload: {
                                  ...(drawer.form.payload as object),
                                  issuedDate: e.target.value || '',
                                },
                              },
                            })
                          }
                        />
                      </Field>
                    ) : (
                      <Field label="Version">
                        <Input
                          value={drawer.form.versionLabel ?? ''}
                          disabled={drawer.mode === 'view'}
                          onChange={(e) =>
                            setDrawer({
                              ...drawer,
                              form: { ...drawer.form, versionLabel: e.target.value },
                            })
                          }
                        />
                      </Field>
                    )}
                    <Field label="Effective From">
                      <Input
                        type="date"
                        value={drawer.form.effectiveFrom ?? ''}
                        disabled={drawer.mode === 'view'}
                        onChange={(e) =>
                          setDrawer({
                            ...drawer,
                            form: {
                              ...drawer.form,
                              effectiveFrom: e.target.value || null,
                            },
                          })
                        }
                      />
                    </Field>
                  </div>
                  <Field label="Effective To">
                    <Input
                      type="date"
                      value={drawer.form.effectiveTo ?? ''}
                      disabled={drawer.mode === 'view'}
                      onChange={(e) =>
                        setDrawer({
                          ...drawer,
                          form: { ...drawer.form, effectiveTo: e.target.value || null },
                        })
                      }
                    />
                  </Field>
                  {screenKey === 'Applicability' ? (
                    <TaxWorkspaceDetailFields
                      screenKey={screenKey}
                      sectionFilter="Rule Details"
                      disabled={drawer.mode === 'view'}
                      payload={(drawer.form.payload as Record<string, unknown>) ?? {}}
                      onChange={(payload) =>
                        setDrawer({
                          ...drawer,
                          form: { ...drawer.form, payload },
                        })
                      }
                    />
                  ) : null}
                  {screenKey === 'TaxableEarnings' ? (
                    <TaxWorkspaceDetailFields
                      screenKey={screenKey}
                      sectionFilter="Component Details"
                      disabled={drawer.mode === 'view'}
                      payload={(drawer.form.payload as Record<string, unknown>) ?? {}}
                      onChange={(payload) =>
                        setDrawer({
                          ...drawer,
                          form: { ...drawer.form, payload },
                        })
                      }
                    />
                  ) : null}
                </TabsContent>

                {tabs
                  .filter((t) => t.id !== 'basic')
                  .map((tab) => (
                    <TabsContent key={tab.id} value={tab.id} className="mt-0">
                      <TaxWorkspaceDetailFields
                        screenKey={screenKey}
                        sectionFilter={tab.id}
                        disabled={drawer.mode === 'view'}
                        payload={(drawer.form.payload as Record<string, unknown>) ?? {}}
                        onChange={(payload) =>
                          setDrawer({
                            ...drawer,
                            form: {
                              ...drawer.form,
                              payload,
                              name:
                                screenKey === 'TaxMapping' &&
                                typeof payload.payrollComponentName === 'string'
                                  ? `${payload.payrollComponentCode ?? ''} → ${payload.taxCategory ?? 'Tax category'}`.trim()
                                  : drawer.form.name,
                              code:
                                screenKey === 'TaxMapping' &&
                                typeof payload.payrollComponentCode === 'string'
                                  ? String(payload.payrollComponentCode)
                                  : drawer.form.code,
                            },
                          })
                        }
                      />
                    </TabsContent>
                  ))}
              </SheetBody>
            </Tabs>
          ) : null}

          <SheetFooter className="shrink-0 gap-2 border-t px-6 py-4 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => setDrawer(null)}>
              Cancel
            </Button>
            {drawer && drawer.mode !== 'view' ? (
              <>
                {screenKey !== 'Applicability' && screenKey !== 'TaxableEarnings' ? (
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={save.isPending || !drawer.form.name.trim()}
                    onClick={() => save.mutate(true)}
                  >
                    Save Draft
                  </Button>
                ) : null}
                <Button
                  type="button"
                  disabled={save.isPending || !drawer.form.name.trim()}
                  onClick={() => save.mutate(false)}
                >
                  {screenKey === 'CountryTaxIdentity'
                    ? 'Save Country Tax Identity'
                    : screenKey === 'GovernmentUpdates'
                      ? 'Save Update'
                      : screenKey === 'Applicability'
                        ? 'Save Applicability'
                        : screenKey === 'TaxableEarnings'
                          ? 'Save Taxable Earning'
                          : 'Save Changes'}
                </Button>
              </>
            ) : null}
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </section>
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label>
        {label}
        {required ? <span className="text-destructive"> *</span> : null}
      </Label>
      {children}
    </div>
  );
}

function VersionWorkflowLoader({
  publicId,
  fallback,
  onClose,
}: {
  publicId: string;
  fallback: TaxRuleVersion | null;
  onClose: () => void;
}) {
  const detail = useQuery({
    queryKey: [...globalTaxWorkspaceKeys.all, 'version', publicId],
    queryFn: () => globalTaxWorkspaceApi.getVersion(publicId),
  });

  const version = detail.data ?? (fallback?.publicId ? fallback : null);
  if (detail.isLoading && !version) {
    return <p className="text-sm text-muted-foreground">Loading version workflow…</p>;
  }
  if (detail.isError && !version) {
    return <p className="text-sm text-destructive">{getErrorMessage(detail.error)}</p>;
  }
  if (!version) {
    return <p className="text-sm text-muted-foreground">Version details unavailable.</p>;
  }
  return <TaxVersionWorkflowPanel version={version} onClose={onClose} />;
}
