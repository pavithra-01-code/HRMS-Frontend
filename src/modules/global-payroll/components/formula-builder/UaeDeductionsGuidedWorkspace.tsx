import {
  ArrowUpDown,
  CheckCircle2,
  Clock3,
  Download,
  FileCode2,
  GitBranch,
  Layers,
  MoreVertical,
  Pencil,
  Plus,
  PowerOff,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import type {
  GlobalPayrollComponentListItem,
  GlobalPayrollFormulaFunction,
  GlobalPayrollFormulaListItem,
  GlobalPayrollFormulaVariable,
} from '@/services/hrms/globalPayroll';
import { cn } from '@/utils/cn';

import {
  useCreateFormulaVersion,
  useDeactivateComponent,
  usePublishFormula,
  useValidateFormula,
} from '../../hooks/useGlobalPayroll';
import {
  buildCatalogueCsv,
  buildFormulaCatalogueRows,
  computeCatalogueStats,
  filterAndSortCatalogueRows,
  type CatalogueSortDir,
  type CatalogueSortField,
  type FormulaCatalogueRow,
} from '../../utils/formulaCatalogueHelpers';
import { isDamageRecoveryComponent } from '../../utils/uaeDamageRecoveryConfig';
import {
  FormulaCatalogueDrawer,
  type DrawerMode,
  type DrawerTab,
} from './FormulaCatalogueDrawer';

export interface UaeDeductionsGuidedWorkspaceProps {
  countryCode: string;
  currencyCode: string;
  components: GlobalPayrollComponentListItem[];
  formulas: GlobalPayrollFormulaListItem[];
  variables: GlobalPayrollFormulaVariable[];
  functions: GlobalPayrollFormulaFunction[];
  initialComponentCode?: string | null;
  selectedComponentCode?: string | null;
  externalCategoryFilter?: string | null;
  onSelectComponentCode?: (code: string) => void;
  onDirtyChange: (dirty: boolean) => void;
  onSwitchToLegacy: (opts?: { componentCode?: string }) => void;
}

const PAGE_SIZE = 10;

export function UaeDeductionsGuidedWorkspace({
  countryCode,
  currencyCode,
  components,
  formulas,
  variables,
  functions,
  initialComponentCode,
  selectedComponentCode,
  externalCategoryFilter,
  onSelectComponentCode,
  onDirtyChange,
}: UaeDeductionsGuidedWorkspaceProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  useEffect(() => {
    if (externalCategoryFilter) {
      setCategoryFilter(externalCategoryFilter);
      setPage(1);
    }
  }, [externalCategoryFilter]);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortField, setSortField] = useState<CatalogueSortField>('name');
  const [sortDir, setSortDir] = useState<CatalogueSortDir>('asc');
  const [page, setPage] = useState(1);

  // Drawer state — closed by default so the full-width catalogue table is unobstructed;
  // opens as a right slide-over drawer when a row, Edit, or Add Formula is clicked.
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<DrawerMode>('existing');
  const [drawerInitialTab, setDrawerInitialTab] = useState<DrawerTab>('configuration');
  const [selectedRowKey, setSelectedRowKey] = useState<string | null>(null);
  const [actionBanner, setActionBanner] = useState<{ tone: 'ok' | 'err'; text: string } | null>(
    null,
  );

  // Quick row-menu mutations
  const createVersion = useCreateFormulaVersion();
  const validateFormula = useValidateFormula();
  const publishFormula = usePublishFormula();
  const deactivateComponent = useDeactivateComponent();

  // Build live rows from actual backend components & formulas
  const allRows = useMemo(
    () => buildFormulaCatalogueRows(components, formulas, countryCode),
    [components, formulas, countryCode],
  );

  // Available categories dynamically derived from live data
  const categoryOptions = useMemo(() => {
    const set = new Set<string>();
    for (const r of allRows) set.add(r.category);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [allRows]);

  // If current category filter has 0 matches (e.g. non-deduction country pack), fall back to 'all'
  const effectiveCategory =
    categoryFilter !== 'all' && !categoryOptions.includes(categoryFilter)
      ? 'all'
      : categoryFilter;

  // Filtered + sorted rows
  const filteredRows = useMemo(
    () =>
      filterAndSortCatalogueRows(allRows, {
        search,
        category: effectiveCategory,
        status: statusFilter,
        sortField,
        sortDir,
      }),
    [allRows, search, effectiveCategory, statusFilter, sortField, sortDir],
  );

  // KPI stats for current category scope (real data)
  const scopedRowsForStats = useMemo(
    () =>
      effectiveCategory === 'all'
        ? allRows
        : allRows.filter((r) => r.category === effectiveCategory),
    [allRows, effectiveCategory],
  );
  const stats = useMemo(() => computeCatalogueStats(scopedRowsForStats), [scopedRowsForStats]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredRows.slice(start, start + PAGE_SIZE);
  }, [filteredRows, safePage]);

  // Auto-select initialComponentCode or Damage Recovery on first load
  useEffect(() => {
    if (allRows.length === 0) return;
    if (selectedRowKey && allRows.some((r) => r.rowKey === selectedRowKey)) return;

    const initialCode = (initialComponentCode ?? '').trim().toUpperCase();
    const match =
      (initialCode
        ? allRows.find((r) => r.componentCode.toUpperCase() === initialCode)
        : undefined) ??
      allRows.find((r) => isDamageRecoveryComponent(r.componentCode, r.formulaCode)) ??
      filteredRows[0] ??
      allRows[0];

    if (match) {
      setSelectedRowKey(match.rowKey);
      if (initialCode && match.componentCode.toUpperCase() === initialCode) {
        setDrawerMode('existing');
        setDrawerOpen(true);
      }
    }
  }, [allRows, filteredRows, initialComponentCode, selectedRowKey]);

  const selectedRow = useMemo(
    () => allRows.find((r) => r.rowKey === selectedRowKey) ?? null,
    [allRows, selectedRowKey],
  );

  function toggleSort(field: CatalogueSortField) {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  }

  // Sync external Global Component dropdown selection -> select row and open right drawer
  useEffect(() => {
    const code = (selectedComponentCode ?? '').trim().toUpperCase();
    if (!code || allRows.length === 0) return;
    const match = allRows.find((r) => r.componentCode.toUpperCase() === code);
    if (match) {
      setSelectedRowKey(match.rowKey);
      setDrawerMode('existing');
      setDrawerInitialTab('configuration');
      setDrawerOpen(true);
    }
  }, [selectedComponentCode, allRows]);

  function openRowInDrawer(row: FormulaCatalogueRow, tab: DrawerTab = 'configuration') {
    setSelectedRowKey(row.rowKey);
    setDrawerMode('existing');
    setDrawerInitialTab(tab);
    setDrawerOpen(true);
    setActionBanner(null);
    onSelectComponentCode?.(row.componentCode);
  }

  function openAddFormulaDrawer() {
    setDrawerMode('create');
    setDrawerInitialTab('configuration');
    setDrawerOpen(true);
    setActionBanner(null);
  }

  function handleExportCsv() {
    const csv = buildCatalogueCsv(filteredRows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${countryCode.toLowerCase()}-formula-catalogue.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleQuickCreateVersion(row: FormulaCatalogueRow) {
    if (!row.formula) {
      openRowInDrawer(row, 'configuration');
      return;
    }
    setActionBanner(null);
    try {
      await createVersion.mutateAsync({
        id: row.formula.id,
        payload: { notes: `Draft version created from Formula Catalogue for ${row.name}` },
      });
      setActionBanner({ tone: 'ok', text: `Created new Draft version for ${row.formulaCode}.` });
      openRowInDrawer(row, 'configuration');
    } catch (err) {
      setActionBanner({ tone: 'err', text: getErrorMessage(err) });
    }
  }

  async function handleQuickValidate(row: FormulaCatalogueRow) {
    setActionBanner(null);
    openRowInDrawer(row, 'formula');
    if (!row.formula) return;
    try {
      const res = await validateFormula.mutateAsync({
        formulaId: row.formula.id,
        mappedComponentCode: row.componentCode,
        countryCode,
        formulaCode: row.formulaCode,
      });
      setActionBanner({
        tone: res.isValid ? 'ok' : 'err',
        text: res.isValid
          ? `${row.formulaCode} validated successfully.`
          : res.errors.join(' '),
      });
    } catch (err) {
      setActionBanner({ tone: 'err', text: getErrorMessage(err) });
    }
  }

  async function handleQuickPublish(row: FormulaCatalogueRow) {
    if (!row.formula) {
      openRowInDrawer(row, 'configuration');
      return;
    }
    setActionBanner(null);
    try {
      const pub = await publishFormula.mutateAsync(row.formula.id);
      setActionBanner({
        tone: 'ok',
        text: `Published ${pub.code} (${pub.currentVersion?.versionLabel ?? 'v1.0'}).`,
      });
    } catch (err) {
      setActionBanner({ tone: 'err', text: getErrorMessage(err) });
    }
  }

  async function handleQuickDeactivate(row: FormulaCatalogueRow) {
    if (!row.component) return;
    setActionBanner(null);
    try {
      await deactivateComponent.mutateAsync(row.component.id);
      setActionBanner({ tone: 'ok', text: `Deactivated component ${row.componentCode}.` });
    } catch (err) {
      setActionBanner({ tone: 'err', text: getErrorMessage(err) });
    }
  }

  const workspaceTitle =
    effectiveCategory === 'all'
      ? `${countryCode === 'AE' ? 'UAE' : countryCode} – All Payroll Formulas`
      : `${countryCode === 'AE' ? 'UAE' : countryCode} – ${effectiveCategory}`;

  return (
    <div className="w-full space-y-3" data-testid="uae-formula-catalogue-workspace">
      {/* FULL-WIDTH MAIN CATALOGUE */}
      <div className="w-full space-y-3">
        {/* Action feedback banner */}
        {actionBanner && (
          <div
            className={cn(
              'rounded-lg border px-3 py-2 text-xs',
              actionBanner.tone === 'ok'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                : 'border-destructive/40 bg-destructive/10 text-destructive',
            )}
          >
            {actionBanner.text}
          </div>
        )}

        {/* Toolbar: Search, Category, Status, Export, + Add Formula */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="h-9 pl-8 text-xs"
              placeholder="Search formula by name or code…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <Select
            value={effectiveCategory}
            onValueChange={(v) => {
              setCategoryFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-9 w-[165px] text-xs">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">
                All Categories
              </SelectItem>
              {categoryOptions.map((cat) => (
                <SelectItem key={cat} value={cat} className="text-xs">
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={statusFilter}
            onValueChange={(v) => {
              setStatusFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-9 w-[135px] text-xs">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">
                All Statuses
              </SelectItem>
              <SelectItem value="active" className="text-xs">
                Active / Published
              </SelectItem>
              <SelectItem value="draft" className="text-xs">
                Draft
              </SelectItem>
              <SelectItem value="inactive" className="text-xs">
                Inactive
              </SelectItem>
            </SelectContent>
          </Select>

          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-9 w-9 shrink-0"
            title="Export filtered catalogue to CSV"
            onClick={handleExportCsv}
          >
            <Download className="h-4 w-4" />
          </Button>

          <Button
            type="button"
            size="sm"
            className="h-9 bg-primary px-3.5 font-semibold text-primary-foreground hover:bg-primary/90"
            onClick={openAddFormulaDrawer}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Add Formula
          </Button>
        </div>

        {/* Formula Catalogue Table */}
        <div className="overflow-hidden rounded-xl border border-border/80 bg-card">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border/80 bg-muted/25 text-[11px] font-medium text-muted-foreground">
                  <th className="w-9 px-3 py-2.5">#</th>
                  <th className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => toggleSort('name')}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Formula / Component
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => toggleSort('category')}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Category
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5">Calculation Type</th>
                  <th className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => toggleSort('formulaCode')}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Formula Code
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => toggleSort('status')}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Status
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {pagedRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                      No payroll formulas match your current filters. Try clearing the search or
                      click <strong>+ Add Formula</strong> to configure a new rule.
                    </td>
                  </tr>
                ) : (
                  pagedRows.map((row, idx) => {
                    const isSelected = drawerOpen && drawerMode === 'existing' && row.rowKey === selectedRowKey;
                    const serial = (safePage - 1) * PAGE_SIZE + idx + 1;
                    return (
                      <tr
                        key={row.rowKey}
                        onClick={() => openRowInDrawer(row, 'configuration')}
                        className={cn(
                          'cursor-pointer transition-colors hover:bg-muted/30',
                          isSelected &&
                            'bg-primary/10 ring-1 ring-inset ring-primary/70 hover:bg-primary/15',
                        )}
                      >
                        <td className="px-3 py-2.5 font-mono text-muted-foreground">{serial}</td>
                        <td className="px-3 py-2.5">
                          <div className="font-semibold text-foreground">{row.name}</div>
                          <div className="font-mono text-[10px] text-muted-foreground">
                            {row.componentCode}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <Badge
                            variant="outline"
                            className={cn(
                              'whitespace-nowrap text-[10px] font-medium',
                              row.category === 'Employee Deductions'
                                ? 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                                : row.category === 'Statutory'
                                  ? 'border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
                                  : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
                            )}
                          >
                            {row.category}
                          </Badge>
                        </td>
                        <td className="px-3 py-2.5 text-muted-foreground">{row.calculationType}</td>
                        <td className="px-3 py-2.5 font-mono text-[11px] font-medium text-primary">
                          {row.formulaCode}
                        </td>
                        <td className="px-3 py-2.5">
                          <span
                            className={cn(
                              'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium',
                              row.status === 'Active' || row.status === 'Published'
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : row.status === 'Draft'
                                  ? 'bg-amber-500/15 text-amber-400'
                                  : 'bg-muted text-muted-foreground',
                            )}
                          >
                            <span
                              className={cn(
                                'h-1.5 w-1.5 rounded-full',
                                row.status === 'Active' || row.status === 'Published'
                                  ? 'bg-emerald-400'
                                  : row.status === 'Draft'
                                    ? 'bg-amber-400'
                                    : 'bg-muted-foreground',
                              )}
                            />
                            {row.status}
                          </span>
                        </td>
                        <td
                          className="px-3 py-2.5 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1">
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="h-7 w-7"
                              title={`Edit ${row.name}`}
                              aria-label={`Edit ${row.name}`}
                              onClick={() => openRowInDrawer(row, 'configuration')}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-muted-foreground"
                                  aria-label={`More actions for ${row.name}`}
                                >
                                  <MoreVertical className="h-3.5 w-3.5" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-48">
                                <DropdownMenuItem
                                  onClick={() => openRowInDrawer(row, 'formula')}
                                  className="text-xs"
                                >
                                  <FileCode2 className="mr-2 h-3.5 w-3.5" />
                                  View Formula AST
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => void handleQuickCreateVersion(row)}
                                  className="text-xs"
                                >
                                  <GitBranch className="mr-2 h-3.5 w-3.5" />
                                  Create New Version
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => void handleQuickValidate(row)}
                                  className="text-xs"
                                >
                                  <ShieldCheck className="mr-2 h-3.5 w-3.5" />
                                  Validate Formula
                                </DropdownMenuItem>
                                {!row.isPublished && row.formula && (
                                  <DropdownMenuItem
                                    onClick={() => void handleQuickPublish(row)}
                                    className="text-xs text-emerald-400"
                                  >
                                    <Send className="mr-2 h-3.5 w-3.5" />
                                    Publish Formula
                                  </DropdownMenuItem>
                                )}
                                {row.component && row.isActive && (
                                  <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      onClick={() => void handleQuickDeactivate(row)}
                                      className="text-xs text-destructive"
                                    >
                                      <PowerOff className="mr-2 h-3.5 w-3.5" />
                                      Deactivate Component
                                    </DropdownMenuItem>
                                  </>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Table Footer & Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 bg-muted/15 px-3.5 py-2 text-[11px] text-muted-foreground">
            <span>
              {filteredRows.length === 0
                ? 'Showing 0 of 0'
                : `Showing ${(safePage - 1) * PAGE_SIZE + 1} – ${Math.min(
                    safePage * PAGE_SIZE,
                    filteredRows.length,
                  )} of ${filteredRows.length}`}
            </span>
            {totalPages > 1 && (
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-6 px-2 text-[11px]"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Prev
                </Button>
                <span>
                  Page {safePage} / {totalPages}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-6 px-2 text-[11px]"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* RIGHT-SIDE CONFIGURATION DRAWER */}
      <FormulaCatalogueDrawer
        open={drawerOpen}
        mode={drawerMode}
        onModeChange={(next) => {
          setDrawerMode(next);
          if (next === 'existing' && !selectedRow && allRows[0]) {
            setSelectedRowKey(allRows[0].rowKey);
          }
        }}
        selectedRow={selectedRow}
        countryCode={countryCode}
        currencyCode={currencyCode}
        components={components}
        formulas={formulas}
        variables={variables}
        functions={functions}
        initialTab={drawerInitialTab}
        onClose={() => setDrawerOpen(false)}
        onDirtyChange={onDirtyChange}
      />
    </div>
  );
}
