import { Layers, RefreshCw } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import type { GlobalPayrollComponentDetail } from '@/services/hrms/globalPayroll';

import {
  COMPONENT_CATEGORIES,
  UAE_COMPONENT_CATEGORIES,
} from '../constants/globalPayroll.constants';
import { useWorkspaceContext } from '../context/WorkspaceContext';
import { useGlobalPayrollSessionScope } from '../hooks/useGlobalPayrollSessionScope';
import { STATUTORY_OWNED_COMPONENT_CODES } from '../utils/formulaAst';
import {
  useActivateComponent,
  useApplyIndiaConfigurationMapping,
  useApplyUaeConfigurationMapping,
  useDeactivateComponent,
  useDuplicateComponent,
  useGlobalPayrollComponent,
  useGlobalPayrollComponents,
  useGlobalPayrollComponentSummary,
  useGlobalPayrollCountries,
  useGlobalPayrollCountryPacks,
  useGlobalPayrollStatutoryRules,
  useInstallDemoPackage,
  useSeedUaeComponents,
  useSeedUaeFormulas,
} from '../hooks/useGlobalPayroll';
import { AddComponentForm } from './AddComponentForm';
import { ComponentDrawer } from './ComponentDrawer';
import { ComponentTable } from './ComponentTable';
import { WorkspaceCategoryTabs } from './workspace/WorkspaceCategoryTabs';
import { WorkspaceModuleHeader } from './workspace/WorkspaceModuleHeader';
import { WorkspaceSummaryCards } from './workspace/WorkspaceSummaryCards';

const DEMO_PACKAGE_BY_COUNTRY: Record<string, string> = {
  US: 'US_STANDARD_DEMO',
  GB: 'UK_STANDARD_DEMO',
};

/** Common India component → statutory rule code mappings when notes link is missing. */
const COMPONENT_TO_STATUTORY_RULE: Record<string, string> = {
  PF: 'PF-IN',
  ESI: 'ESI-IN',
  PT: 'PT-TN',
  TDS: 'TDS-IN',
  EMP_PF: 'PF-IN',
  EMP_ESI: 'ESI-IN',
  EMP_EPF: 'PF-IN',
  EMP_EPS: 'PF-IN',
  VPF: 'PF-IN',
  GPSSA: 'UAE-GPSSA',
  GCC_SOCIAL_INSURANCE: 'UAE-GCC-SOCIAL',
  ILOE: 'UAE-ILOE',
  EMPLOYER_PENSION: 'UAE-EMPLOYER-PENSION',
  EOSB_GRATUITY: 'UAE-EOSB',
};

const CATEGORY_TAB_ALIASES: Record<string, string[]> = {
  Earnings: ['Earnings', 'Earning'],
  Deduction: ['Deduction', 'Deductions', 'Employee Deduction'],
  Contribution: ['Contribution', 'Employer Contribution', 'Employer Contributions'],
  Benefit: ['Benefit', 'Benefits'],
  Reimbursement: ['Reimbursement', 'Reimbursements'],
  Adjustment: ['Adjustment', 'Adjustments'],
  Statutory: ['Statutory'],
  'Fixed Earnings': ['Fixed Earnings'],
  'Variable Earnings': ['Variable Earnings'],
  Reimbursements: ['Reimbursements'],
  'Additional Earnings': ['Additional Earnings'],
  'Employee Deductions': ['Employee Deductions'],
  'Employer Liabilities': ['Employer Liabilities'],
};

export function GlobalComponentsWorkspacePanel() {
  const workspace = useWorkspaceContext();
  const countryPacks = useGlobalPayrollCountryPacks();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [countryFilter, setCountryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState('overview');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const indiaSyncStarted = useRef(false);
  const uaeSyncStarted = useRef(false);
  const demoInstallStarted = useRef<string | null>(null);

  const { lockedCountryCode, canSwitchCountry } = useGlobalPayrollSessionScope();
  const packsReady = countryPacks.isSuccess || countryPacks.isError;
  const selectedPack = countryPacks.data?.find((p) => p.id === workspace.countryPackId);
  const contextCountry = selectedPack?.countryCode;
  // Hold catalog queries until packs resolve when a pack id is in the URL, so we
  // filter by the pack country on the first fetch (avoids empty/unscoped flashes).
  const catalogReady =
    !workspace.countryPackId || packsReady;

  // Keep the table country filter aligned with session country / selected Country Pack.
  useEffect(() => {
    if (lockedCountryCode) {
      setCountryFilter(lockedCountryCode);
      return;
    }
    if (contextCountry) {
      setCountryFilter(contextCountry);
      return;
    }
    if (packsReady && !workspace.countryPackId) {
      setCountryFilter('all');
    }
  }, [lockedCountryCode, contextCountry, packsReady, workspace.countryPackId]);

  const effectiveCountry =
    lockedCountryCode
    ?? (countryFilter !== 'all' ? countryFilter : contextCountry || undefined);

  // One scoped fetch per country — filter category/search/status client-side so we
  // do not hammer the remote DB with parallel component list calls.
  const catalogParams = useMemo(() => {
    const params: { countryCode?: string } = {};
    if (effectiveCountry) params.countryCode = effectiveCountry;
    return params;
  }, [effectiveCountry]);

  const summary = useGlobalPayrollComponentSummary();
  const catalog = useGlobalPayrollComponents(catalogParams, { enabled: catalogReady });
  const statutoryRules = useGlobalPayrollStatutoryRules({
    countryCode: effectiveCountry || undefined,
  });
  const countries = useGlobalPayrollCountries();
  const editing = useGlobalPayrollComponent(formOpen ? editingId : null);
  const duplicate = useDuplicateComponent();
  const activate = useActivateComponent();
  const deactivate = useDeactivateComponent();
  const applyIndia = useApplyIndiaConfigurationMapping();
  const applyUae = useApplyUaeConfigurationMapping();
  const seedUae = useSeedUaeComponents();
  const seedUaeFormulas = useSeedUaeFormulas();
  const installDemo = useInstallDemoPackage();
  const syncBusy =
    applyIndia.isPending ||
    applyUae.isPending ||
    seedUae.isPending ||
    seedUaeFormulas.isPending ||
    installDemo.isPending;

  async function refetchCatalog() {
    await Promise.all([catalog.refetch(), summary.refetch()]);
  }

  function resolveStatutoryRuleCodeForComponent(componentCode: string): string | null {
    const code = componentCode.trim().toUpperCase();
    const mapped = COMPONENT_TO_STATUTORY_RULE[code];
    const rules = statutoryRules.data ?? [];
    if (mapped) {
      const hit = rules.find((r) => r.code.toUpperCase() === mapped);
      if (hit) return hit.code;
    }
    const byPrefix = rules.find(
      (r) =>
        r.code.toUpperCase() === code ||
        r.code.toUpperCase().startsWith(`${code}-`) ||
        r.ruleType.toUpperCase() === code,
    );
    return byPrefix?.code ?? mapped ?? null;
  }

  function openFormulaForComponent(componentCode: string) {
    setActionError(null);
    if (STATUTORY_OWNED_COMPONENT_CODES.has(componentCode.toUpperCase())) {
      const ruleCode = resolveStatutoryRuleCodeForComponent(componentCode);
      if (ruleCode) {
        setDrawerOpen(false);
        workspace.openFormulaBuilderForStatutoryRule(ruleCode);
        return;
      }
      setActionError(
        `${componentCode} is calculated by Statutory Rules. Open Statutory Rules and create a formula for the matching rule (e.g. PF-IN).`,
      );
      return;
    }
    setDrawerOpen(false);
    workspace.openFormulaBuilderForComponent(componentCode);
  }

  async function syncFromIndiaPayroll() {
    setActionError(null);
    setActionMessage(null);
    try {
      const result = await applyIndia.mutateAsync({ includeWarnings: true });
      await refetchCatalog();
      const warningHint =
        result.warnings.length > 0
          ? ` · ${result.warnings.length} warning(s)`
          : '';
      setActionMessage(
        `Synced from India Payroll (ops/payroll/configuration): created ${result.createdCount}, skipped ${result.skippedCount}${warningHint}. Draft until Publish.`,
      );
      if (result.createdCount === 0 && result.skippedCount === 0) {
        setActionError(
          result.warnings[0] ??
            'No India Payroll source rows were found for this company. Open /ops/payroll/configuration first, then sync again.',
        );
      }
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  }

  async function syncFromUaePayroll() {
    setActionError(null);
    setActionMessage(null);
    try {
      const seedResult = await seedUae.mutateAsync();
      const formulaSeedResult = await seedUaeFormulas.mutateAsync();
      const result = await applyUae.mutateAsync({ includeWarnings: true });
      await refetchCatalog();
      const warningHint =
        result.warnings.length > 0
          ? ` · ${result.warnings.length} warning(s)`
          : '';
      setActionMessage(
        `Synced UAE / Dubai: ${seedResult.createdCount} components created (${seedResult.skippedCount} existing across 7 exact categories), ${formulaSeedResult.formulasCreated} formulas & ${formulaSeedResult.statutoryCreated} statutory rules seeded${warningHint}. Draft until Publish.`,
      );
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  }

  useEffect(() => {
    // Wait until country packs resolve so a US/UK pack in the URL is not mistaken for "no pack".
    if (!catalogReady) return;
    // Country-specific bootstrap only. US/UK use Demo Packages — do not overwrite with India sync.
    if (contextCountry === 'AE') {
      if (uaeSyncStarted.current) return;
      uaeSyncStarted.current = true;
      void syncFromUaePayroll();
      return;
    }
    if (contextCountry === 'US' || contextCountry === 'GB') {
      return;
    }
    if (contextCountry === 'IN' || !contextCountry) {
      if (indiaSyncStarted.current) return;
      indiaSyncStarted.current = true;
      void syncFromIndiaPayroll();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalogReady, contextCountry]);

  // US/UK: if the scoped catalog is empty, install the matching demo package once.
  useEffect(() => {
    if (!catalogReady || !contextCountry) return;
    const packageCode = DEMO_PACKAGE_BY_COUNTRY[contextCountry];
    if (!packageCode) return;
    if (!catalog.isSuccess || catalog.isFetching) return;
    if ((catalog.data?.length ?? 0) > 0) return;
    if (demoInstallStarted.current === packageCode) return;
    demoInstallStarted.current = packageCode;
    void (async () => {
      setActionError(null);
      try {
        const result = await installDemo.mutateAsync({
          packageCode,
          installAsDraft: true,
        });
        await refetchCatalog();
        setActionMessage(
          `Installed ${packageCode}: created ${result.createdCount}, skipped ${result.skippedCount}. Draft until Publish.`,
        );
      } catch (err) {
        demoInstallStarted.current = null;
        setActionError(getErrorMessage(err));
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    catalogReady,
    contextCountry,
    catalog.isSuccess,
    catalog.isFetching,
    catalog.data,
  ]);

  const HIDDEN_LEGACY_COMPONENT_CODES = useMemo(
    () =>
      new Set([
        'GEN_BASIC',
        'GEN_HRA',
        'GEN_SPECIAL',
        'INTERN_BASIC',
        'INTERN_HRA',
        'INTERN_SPECIAL',
      ]),
    [],
  );

  const visibleCatalogRows = useMemo(
    () =>
      (catalog.data ?? []).filter((row) => {
        if (HIDDEN_LEGACY_COMPONENT_CODES.has(row.code.trim().toUpperCase())) {
          return false;
        }
        const normalizedCategory = row.category.trim().toLowerCase();
        if (normalizedCategory === 'reimbursement' || normalizedCategory === 'reimbursements') {
          return false;
        }
        return true;
      }),
    [catalog.data, HIDDEN_LEGACY_COMPONENT_CODES],
  );

  const categoryCounts = useMemo(() => {
    const rows = visibleCatalogRows;
    const counts: Record<string, number> = { all: rows.length };
    for (const category of COMPONENT_CATEGORIES) {
      const aliases = CATEGORY_TAB_ALIASES[category] ?? [category];
      counts[category] = rows.filter((row) =>
        aliases.some((alias) => row.category.toLowerCase() === alias.toLowerCase()),
      ).length;
    }
    return counts;
  }, [visibleCatalogRows]);

  const categoryTabs = useMemo(() => {
    const isUaeView = effectiveCountry?.toUpperCase() === 'AE';
    if (isUaeView) {
      return [
        { key: 'all', label: 'All', count: categoryCounts.all ?? 0 },
        ...UAE_COMPONENT_CATEGORIES.map((category) => ({
          key: category,
          label: category,
          count: categoryCounts[category] ?? 0,
        })),
      ];
    }
    const legacyCategories = [
      'Earnings',
      'Deduction',
      'Contribution',
      'Benefit',
      'Adjustment',
      'Statutory',
    ];
    const extraUaeCategories = UAE_COMPONENT_CATEGORIES.filter(
      (cat) => cat !== 'Statutory' && (categoryCounts[cat] ?? 0) > 0,
    );
    return [
      { key: 'all', label: 'All', count: categoryCounts.all ?? 0 },
      ...legacyCategories.map((category) => ({
        key: category,
        label:
          category === 'Contribution'
            ? 'Employer Contributions'
            : category === 'Deduction'
              ? 'Deductions'
              : category === 'Benefit'
                ? 'Benefits'
                : category === 'Reimbursement'
                  ? 'Reimbursements'
                  : category === 'Adjustment'
                    ? 'Adjustments'
                    : category,
        count: categoryCounts[category] ?? 0,
      })),
      ...extraUaeCategories.map((category) => ({
        key: category,
        label: category,
        count: categoryCounts[category] ?? 0,
      })),
    ];
  }, [categoryCounts, effectiveCountry]);

  function openComponent(id: string, tab = 'overview') {
    setSelectedId(id);
    setDrawerTab(tab);
    setDrawerOpen(true);
  }

  function openCreate() {
    setEditingId(null);
    setFormOpen(true);
  }

  function openEdit(id: string) {
    setEditingId(id);
    setFormOpen(true);
  }

  function onSaved(component: GlobalPayrollComponentDetail) {
    setSelectedId(component.id);
    setDrawerTab('overview');
    setDrawerOpen(true);
  }

  async function onDuplicate(id: string) {
    setActionError(null);
    setActionMessage(null);
    try {
      const copy = await duplicate.mutateAsync(id);
      setActionMessage(`Duplicated as ${copy.name}.`);
      openComponent(copy.id);
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  }

  async function onActivate(id: string) {
    setActionError(null);
    setActionMessage(null);
    try {
      await activate.mutateAsync(id);
      setActionMessage('Component activated.');
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  }

  async function onDeactivate(id: string) {
    setActionError(null);
    setActionMessage(null);
    try {
      await deactivate.mutateAsync(id);
      setActionMessage('Component deactivated.');
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  }

  const scopedRows = visibleCatalogRows;
  const tableRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedRows.filter((row) => {
      if (categoryFilter !== 'all') {
        const aliases = CATEGORY_TAB_ALIASES[categoryFilter] ?? [categoryFilter];
        if (!aliases.some((alias) => row.category.toLowerCase() === alias.toLowerCase())) {
          return false;
        }
      }
      if (statusFilter !== 'all' && row.status.toLowerCase() !== statusFilter.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      return (
        row.name.toLowerCase().includes(q) ||
        row.code.toLowerCase().includes(q) ||
        (row.description?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [scopedRows, search, categoryFilter, statusFilter]);

  const summaryItems = useMemo(() => {
    const useScoped = Boolean(effectiveCountry);
    const rows = scopedRows;
    const total = useScoped ? rows.length : (summary.data?.totalComponents ?? rows.length);
    const active = useScoped
      ? rows.filter((r) => r.status.toLowerCase() === 'active').length
      : (summary.data?.activeComponents ?? 0);
    const draft = useScoped
      ? rows.filter((r) => r.status.toLowerCase() === 'draft').length
      : (summary.data?.draftComponents ?? 0);
    const inactive = useScoped
      ? rows.filter((r) => r.status.toLowerCase() === 'inactive').length
      : (summary.data?.inactiveComponents ?? 0);
    return [
      {
        key: 'total',
        label: 'Total',
        value: total,
        tone: 'primary' as const,
        icon: Layers,
      },
      {
        key: 'active',
        label: 'Active',
        value: active,
        tone: 'success' as const,
      },
      {
        key: 'draft',
        label: 'Draft',
        value: draft,
        tone: 'warning' as const,
      },
      {
        key: 'inactive',
        label: 'Inactive',
        value: inactive,
        tone: 'default' as const,
      },
    ];
  }, [effectiveCountry, scopedRows, summary.data]);

  return (
    <div className="flex h-full min-h-[420px] flex-col gap-3">
      <WorkspaceModuleHeader
        title="Global Components"
        description={
          contextCountry
            ? `Company component catalog for this configuration context · filtered to ${contextCountry}.`
            : 'Company component catalog available to this configuration context.'
        }
        icon={<Layers className="h-4 w-4" />}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9"
              disabled={syncBusy}
              onClick={() => void syncFromIndiaPayroll()}
            >
              <RefreshCw
                className={`mr-1.5 h-3.5 w-3.5 ${applyIndia.isPending ? 'animate-spin' : ''}`}
              />
              Sync from India Payroll
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9"
              disabled={syncBusy}
              onClick={() => void syncFromUaePayroll()}
            >
              <RefreshCw
                className={`mr-1.5 h-3.5 w-3.5 ${applyUae.isPending ? 'animate-spin' : ''}`}
              />
              Sync UAE / Dubai Config
            </Button>
          </div>
        }
      />

      <WorkspaceSummaryCards items={summaryItems} className="xl:grid-cols-4" />

      {actionMessage ? (
        <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm">
          {actionMessage}
        </p>
      ) : null}

      {actionError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
          {actionError}
        </p>
      ) : null}

      <WorkspaceCategoryTabs
        tabs={categoryTabs}
        value={categoryFilter}
        onChange={setCategoryFilter}
      />

      <ComponentTable
        rows={tableRows}
        loading={
          !catalogReady ||
          catalog.isLoading ||
          (catalog.isFetching && !catalog.data)
        }
        errorMessage={
          catalog.isError
            ? getErrorMessage(catalog.error) ||
              'API request failed. Confirm Hrms.Api is running on port 5112, then retry.'
            : summary.isError
              ? getErrorMessage(summary.error) ||
                'Component summary request failed. Confirm Hrms.Api is running on port 5112, then retry.'
              : null
        }
        onRetry={() => {
          void catalog.refetch();
          void summary.refetch();
        }}
        countryOptions={countries.data ?? []}
        search={search}
        onSearchChange={setSearch}
        categoryFilter={categoryFilter}
        onCategoryFilterChange={setCategoryFilter}
        countryFilter={countryFilter}
        onCountryFilterChange={canSwitchCountry ? setCountryFilter : () => undefined}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        onAdd={openCreate}
        onEdit={(row) => openEdit(row.id)}
        onOpen={(row) => openComponent(row.id)}
        onDuplicate={(row) => void onDuplicate(row.id)}
        onActivate={(row) => void onActivate(row.id)}
        onDeactivate={(row) => void onDeactivate(row.id)}
        onVersionHistory={(row) => openComponent(row.id, 'versions')}
        onEditFormula={(row) => openFormulaForComponent(row.code)}
      />

      <ComponentDrawer
        componentId={selectedId}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onEdit={openEdit}
        onEditFormula={(code) => openFormulaForComponent(code)}
        initialTab={drawerTab}
      />
      <AddComponentForm
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing.data}
        onSaved={onSaved}
      />
    </div>
  );
}
