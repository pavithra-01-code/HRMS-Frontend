import {
  ArrowUpDown,
  Building2,
  CheckCircle2,
  Download,
  FileCode2,
  Gift,
  Landmark,
  MoreVertical,
  Pencil,
  Play,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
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
  FormulaAstNode,
  GlobalPayrollFormulaDetail,
  GlobalPayrollFormulaFunction,
  GlobalPayrollFormulaListItem,
  GlobalPayrollFormulaVariable,
  GlobalPayrollStatutoryRuleListItem,
} from '@/services/hrms/globalPayroll';
import { cn } from '@/utils/cn';

import {
  usePublishFormula,
  usePublishStatutoryRule,
  useSeedUaeFormulas,
  useValidateFormula,
} from '../../hooks/useGlobalPayroll';
import {
  buildStatutoryCatalogueCsv,
  buildStatutoryCatalogueRows,
  filterAndSortStatutoryRows,
  type StatutoryCatalogueRow,
  type StatutorySortDir,
  type StatutorySortField,
} from '../../utils/statutoryCatalogueHelpers';
import {
  StatutoryFormulaDrawer,
  type StatutoryDrawerMode,
  type StatutoryDrawerTab,
} from './StatutoryFormulaDrawer';

export interface UaeEosbGuidedWorkspaceProps {
  countryCode: string;
  currencyCode: string;
  statutoryRules: GlobalPayrollStatutoryRuleListItem[];
  formulas: GlobalPayrollFormulaListItem[];
  variables: GlobalPayrollFormulaVariable[];
  functions: GlobalPayrollFormulaFunction[];
  selectedRuleCode: string;
  onSelectRuleCode: (code: string) => void;
  selectedFormulaDetail: GlobalPayrollFormulaDetail | null;
  onSelectFormulaId: (id: string | null) => void;
  ast: FormulaAstNode;
  onChangeAst: (node: FormulaAstNode) => void;
  onDirtyChange: (dirty: boolean) => void;
  onSwitchToLegacy: (opts?: { ruleCode?: string }) => void;
}

const PAGE_SIZE = 10;

function rowIcon(kind: StatutoryCatalogueRow['kind']) {
  if (kind === 'eosb') return Gift;
  if (kind === 'gpssa') return Landmark;
  if (kind === 'employer_pension') return Building2;
  return ShieldCheck;
}

const HIDDEN_UAE_STATUTORY_RULE_CODES = new Set([
  'UAE-EMPLOYER-PENSION',
  'UAE-GCC-SOCIAL',
  'GPSSA-AE',
  'UAE-ILOE',
  'WPS-AE',
]);

export function UaeEosbGuidedWorkspace({
  countryCode,
  currencyCode,
  statutoryRules,
  formulas,
  variables,
  functions,
  selectedRuleCode,
  onSelectRuleCode,
  onSelectFormulaId,
  onDirtyChange,
}: UaeEosbGuidedWorkspaceProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortField, setSortField] = useState<StatutorySortField>('name');
  const [sortDir, setSortDir] = useState<StatutorySortDir>('asc');
  const [page, setPage] = useState(1);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<StatutoryDrawerMode>('existing');
  const [drawerInitialTab, setDrawerInitialTab] = useState<StatutoryDrawerTab>('configuration');
  const [selectedRowKey, setSelectedRowKey] = useState<string | null>(null);
  const [actionBanner, setActionBanner] = useState<{ tone: 'ok' | 'err'; text: string } | null>(
    null,
  );

  const seedUae = useSeedUaeFormulas();
  const validateFormula = useValidateFormula();
  const publishFormula = usePublishFormula();
  const publishRule = usePublishStatutoryRule();

  const rows = useMemo(
    () =>
      buildStatutoryCatalogueRows(statutoryRules, formulas, countryCode).filter(
        (row) => !HIDDEN_UAE_STATUTORY_RULE_CODES.has(row.ruleCode.trim().toUpperCase()),
      ),
    [statutoryRules, formulas, countryCode],
  );

  const categoryOptions = useMemo(() => {
    const set = new Set<string>();
    for (const r of rows) set.add(r.category);
    return Array.from(set).sort();
  }, [rows]);

  const filteredRows = useMemo(
    () =>
      filterAndSortStatutoryRows(rows, {
        search,
        category: categoryFilter,
        status: statusFilter,
        sortField,
        sortDir,
      }),
    [rows, search, categoryFilter, statusFilter, sortField, sortDir],
  );

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = useMemo(
    () => filteredRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredRows, safePage],
  );

  const selectedRow = useMemo(() => {
    if (selectedRowKey) {
      const found = rows.find((r) => r.key === selectedRowKey);
      if (found) return found;
    }
    if (selectedRuleCode) {
      const byCode = rows.find(
        (r) => r.ruleCode.toUpperCase() === selectedRuleCode.toUpperCase(),
      );
      if (byCode) return byCode;
    }
    return rows[0] ?? null;
  }, [rows, selectedRowKey, selectedRuleCode]);

  // Sync top dropdown selection with row selection
  useEffect(() => {
    if (!selectedRuleCode) return;
    const match = rows.find(
      (r) => r.ruleCode.toUpperCase() === selectedRuleCode.toUpperCase(),
    );
    if (match) {
      setSelectedRowKey(match.key);
      if (match.formula?.id) onSelectFormulaId(match.formula.id);
    }
  }, [selectedRuleCode, rows, onSelectFormulaId]);

  function openRowDrawer(row: StatutoryCatalogueRow, tab: StatutoryDrawerTab = 'configuration') {
    setSelectedRowKey(row.key);
    onSelectRuleCode(row.ruleCode);
    if (row.formula?.id) onSelectFormulaId(row.formula.id);
    setDrawerMode('existing');
    setDrawerInitialTab(tab);
    setDrawerOpen(true);
  }

  function openAddRuleDrawer() {
    setDrawerMode('create');
    setDrawerInitialTab('configuration');
    setDrawerOpen(true);
  }

  function toggleSort(field: StatutorySortField) {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  }

  function handleExportCsv() {
    const csv = buildStatutoryCatalogueCsv(filteredRows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `statutory-rules-${countryCode.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleSeedUae() {
    setActionBanner(null);
    try {
      await seedUae.mutateAsync();
      setActionBanner({ tone: 'ok', text: 'Seeded UAE statutory rules & formulas.' });
    } catch (err) {
      setActionBanner({ tone: 'err', text: getErrorMessage(err) });
    }
  }

  async function handleQuickValidate(row: StatutoryCatalogueRow) {
    if (!row.formula) {
      openRowDrawer(row, 'formula');
      return;
    }
    setActionBanner(null);
    try {
      const res = await validateFormula.mutateAsync({
        astJson: '{"kind":"variable","name":"Salary.Basic"}',
        countryCode,
        formulaCode: row.formulaCode,
      });
      setActionBanner({
        tone: res.isValid ? 'ok' : 'err',
        text: res.isValid
          ? `Validated ${row.formulaCode} successfully.`
          : res.errors.join(' · ') || 'Validation failed.',
      });
    } catch (err) {
      setActionBanner({ tone: 'err', text: getErrorMessage(err) });
    }
  }

  async function handleQuickPublish(row: StatutoryCatalogueRow) {
    setActionBanner(null);
    try {
      if (row.formula) {
        await publishFormula.mutateAsync(row.formula.id);
      }
      if (row.rule) {
        await publishRule.mutateAsync(row.rule.id);
      }
      setActionBanner({ tone: 'ok', text: `Published ${row.ruleName} (${row.formulaCode}).` });
    } catch (err) {
      setActionBanner({ tone: 'err', text: getErrorMessage(err) });
    }
  }

  return (
    <div className="w-full space-y-3" data-testid="uae-statutory-catalogue-workspace">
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

      {/* Toolbar: Search, Category, Status, Seed (if needed), Export, + Add Statutory Rule */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
            className="h-9 pl-8 text-xs"
            placeholder="Search statutory rule by name or code…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            />
          </div>

        <Select
          value={categoryFilter}
          onValueChange={(v) => {
            setCategoryFilter(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="h-9 w-[180px] text-xs">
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

        {countryCode.toUpperCase() === 'AE' && statutoryRules.length === 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
            className="h-9 text-xs"
            disabled={seedUae.isPending}
            onClick={() => void handleSeedUae()}
            >
            <Sparkles className="mr-1.5 h-3.5 w-3.5 text-amber-400" />
            Seed UAE Rules
            </Button>
        )}

                  <Button
                    type="button"
                    variant="outline"
          size="icon"
          className="h-9 w-9 shrink-0"
          title="Export statutory catalogue to CSV"
          onClick={handleExportCsv}
                  >
          <Download className="h-4 w-4" />
                  </Button>

                  <Button
                    type="button"
                    size="sm"
          className="h-9 bg-primary px-3.5 font-semibold text-primary-foreground hover:bg-primary/90"
          onClick={openAddRuleDrawer}
        >
          <Plus className="mr-1.5 h-4 w-4" />
          Add Statutory Rule
              </Button>
                </div>

      {/* Full-Width Statutory Rules Catalogue Table (Matches Fixed Earnings Table) */}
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
                    Statutory Rule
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
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-xs text-muted-foreground">
                    No statutory rules match the current filters. Click{' '}
                    <strong>+ Add Statutory Rule</strong> to create one.
                  </td>
                </tr>
              ) : (
                pageRows.map((row, idx) => {
                  const isSelected = selectedRow?.key === row.key;
                  const isPublished =
                    row.status.toLowerCase() === 'active' ||
                    row.status.toLowerCase() === 'published';

                  return (
                    <tr
                      key={row.key}
                      onClick={() => openRowDrawer(row, 'configuration')}
                      className={cn(
                        'cursor-pointer transition-colors hover:bg-muted/30',
                        isSelected && 'bg-amber-500/5',
                      )}
                    >
                      <td className="px-3 py-3 font-mono text-[11px] text-muted-foreground">
                        {(safePage - 1) * PAGE_SIZE + idx + 1}
                      </td>
                      <td className="px-3 py-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate font-semibold text-foreground">
                              {row.ruleName}
                              </span>
                            <Badge
                              variant="outline"
                              className="h-4 border-indigo-500/30 bg-indigo-500/10 px-1.5 text-[10px] text-indigo-700 dark:text-indigo-300"
                            >
                              {row.classificationLabel}
                      </Badge>
                    </div>
                          <p className="truncate font-mono text-[11px] text-muted-foreground">
                            {row.ruleCode}
                        </p>
                      </div>
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">{row.category}</td>
                      <td className="px-3 py-3 text-muted-foreground">{row.calculationType}</td>
                      <td className="px-3 py-3">
                        <span className="inline-flex items-center gap-1 rounded-md border border-border/70 bg-muted/30 px-2 py-0.5 font-mono text-[11px] text-foreground">
                          <FileCode2 className="h-3 w-3 text-amber-400" />
                          {row.formulaCode}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <Badge
                        variant="outline"
                          className={cn(
                            'text-[11px] font-medium',
                            isPublished
                              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                              : 'border-amber-500/40 bg-amber-500/15 text-amber-400',
                          )}
                        >
                          {row.status}
                              </Badge>
                            </td>
                      <td
                        className="px-3 py-3 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                                <Button
                                  type="button"
                            variant="outline"
                            size="icon"
                            className="h-7 w-7"
                            title={`Edit ${row.ruleName}`}
                            aria-label={`Edit ${row.ruleName}`}
                            onClick={() => openRowDrawer(row, 'configuration')}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                                </Button>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                aria-label="More actions"
                              >
                                <MoreVertical className="h-3.5 w-3.5" />
                                  </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-44 text-xs">
                              <DropdownMenuItem
                                onClick={() => openRowDrawer(row, 'formula')}
                              >
                                <FileCode2 className="mr-2 h-3.5 w-3.5" />
                                Open Formula Builder
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => openRowDrawer(row, 'test')}>
                                <Play className="mr-2 h-3.5 w-3.5" />
                                Test &amp; Preview
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => void handleQuickValidate(row)}>
                                <CheckCircle2 className="mr-2 h-3.5 w-3.5" />
                                Validate
                              </DropdownMenuItem>
                              {!isPublished && (
                                <DropdownMenuItem onClick={() => void handleQuickPublish(row)}>
                                  <Send className="mr-2 h-3.5 w-3.5" />
                                  Publish Rule
                                </DropdownMenuItem>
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

        {/* Footer Pagination */}
        <div className="flex items-center justify-between border-t border-border/70 bg-muted/15 px-3 py-2 text-[11px] text-muted-foreground">
                        <span>
            Showing {pageRows.length} of {filteredRows.length} statutory rules ({countryCode} ·{' '}
            {currencyCode})
                        </span>
          <div className="flex items-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
              className="h-7 px-2 text-[11px]"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
              Previous
        </Button>
            <span className="px-1 font-mono">
              {safePage} / {totalPages}
            </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
              className="h-7 px-2 text-[11px]"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
          </Button>
        </div>
      </div>
      </div>

      {/* Right-Side Slide-Over Drawer (Matches Fixed Earnings Formula Builder) */}
      <StatutoryFormulaDrawer
        open={drawerOpen}
        mode={drawerMode}
        initialTab={drawerInitialTab}
        countryCode={countryCode}
        currencyCode={currencyCode}
        selectedRow={selectedRow}
        statutoryRules={statutoryRules}
        formulas={formulas}
        variables={variables}
        functions={functions}
        onClose={() => setDrawerOpen(false)}
        onModeChange={setDrawerMode}
        onDirtyChange={onDirtyChange}
      />
    </div>
  );
}
