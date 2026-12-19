import {
  Archive,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Eye,
  FileEdit,
  Layers,
  Pencil,
  Plus,
  Search,
  Send,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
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
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import type {
  GlobalPayrollComponentListItem,
  GlobalPayrollStatutoryRuleListItem,
  SaveGlobalPayrollSalaryStructure,
  SaveSalaryStructureLine,
} from '@/services/hrms/globalPayroll';
import { cn } from '@/utils/cn';

import { useWorkspaceContext } from '../context/WorkspaceContext';
import {
  GLOBAL_PAYROLL_ALL_EMPLOYEES,
  GLOBAL_PAYROLL_STRUCTURE_CATEGORY_OPTIONS,
} from '../constants/employeeCategories.constants';
import {
  useCreateSalaryStructureVersion,
  useGlobalPayrollComponents,
  useGlobalPayrollCountries,
  useGlobalPayrollCountryPacks,
  useGlobalPayrollLegalEntities,
  useGlobalPayrollSalaryStructure,
  useGlobalPayrollSalaryStructures,
  useGlobalPayrollSalaryStructureSummary,
  useGlobalPayrollStatutoryRules,
  usePublishSalaryStructure,
  useRetireSalaryStructure,
  useSaveGlobalPayrollSalaryStructure,
  useSeedUaeSalaryStructures,
} from '../hooks/useGlobalPayroll';
import { isDeductionComponent } from '../utils/formulaCatalogueHelpers';
import { validateStructureLinesClient } from '../utils/uaeSalaryStructureModel';
import { categoryBadgeClass } from '../utils/categoryBadge';
import { countryFlagEmoji, formatShortDate, templateStatusTone } from '../utils/status';
import { WorkspaceCategoryTabs } from './workspace/WorkspaceCategoryTabs';
import { WorkspaceModuleHeader } from './workspace/WorkspaceModuleHeader';
import { WorkspaceSummaryCards } from './workspace/WorkspaceSummaryCards';

const EARNING_COMPONENT_CATEGORIES = new Set([
  'fixed earnings',
  'variable earnings',
  'reimbursements',
  'additional earnings',
  'earnings',
  'earning',
  'benefit',
  'reimbursement',
  'contribution',
  'adjustment',
  'other',
]);

/** Statutory rule code → payroll component code used on structure lines. */
const STATUTORY_RULE_TO_COMPONENT: Record<string, string> = {
  'UAE-GPSSA': 'GPSSA',
  'GPSSA-AE': 'GPSSA',
  'UAE-GCC-SOCIAL': 'GCC_SOCIAL_INSURANCE',
  'UAE-ILOE': 'ILOE',
  'UAE-EMPLOYER-PENSION': 'EMPLOYER_PENSION',
  'UAE-EOSB': 'EOSB_GRATUITY',
  'GRATUITY-AE': 'EOSB_GRATUITY',
  'WPS-AE': 'WPS_FEE',
};

type DeductionPickItem = {
  id: string;
  pickKey: string;
  code: string;
  name: string;
  badge: string;
  lineType: 'Statutory' | 'Formula' | 'Fixed';
  formulaReference: string;
  kind: 'rule' | 'component';
};

function isSelectableEarningComponent(component: GlobalPayrollComponentListItem) {
  const category = component.category.trim().toLowerCase();
  return EARNING_COMPONENT_CATEGORIES.has(category) && !isStructureDeductionComponent(component);
}

function isStructureDeductionComponent(component: GlobalPayrollComponentListItem) {
  if (isDeductionComponent(component)) return true;
  const category = component.category.trim().toLowerCase();
  return (
    category === 'statutory' ||
    category.includes('employer liability') ||
    category.includes('employer liabilities') ||
    category === 'deduction' ||
    category === 'deductions'
  );
}

function isSelectableComponentStatus(status: string) {
  const value = status.trim().toLowerCase();
  return value === 'active' || value === 'published' || value === 'draft';
}

function isSelectableStatutoryStatus(status: string) {
  const value = status.trim().toLowerCase();
  return value === 'published' || value === 'active' || value === 'draft';
}

function resolveStatutoryLinkedComponent(
  rule: GlobalPayrollStatutoryRuleListItem,
  components: GlobalPayrollComponentListItem[],
): { componentCode: string; componentName: string } {
  const mapped = STATUTORY_RULE_TO_COMPONENT[rule.code.trim().toUpperCase()];
  if (mapped) {
    const hit = components.find((c) => c.code.toUpperCase() === mapped);
    return { componentCode: hit?.code ?? mapped, componentName: hit?.name ?? rule.name };
  }

  const byRuleType = components.find(
    (c) => c.code.toUpperCase() === rule.ruleType.trim().toUpperCase(),
  );
  if (byRuleType) {
    return { componentCode: byRuleType.code, componentName: byRuleType.name };
  }

  const byFormula = components.find(
    (c) => (c.formulaReference ?? '').trim().toUpperCase() === rule.code.trim().toUpperCase(),
  );
  if (byFormula) {
    return { componentCode: byFormula.code, componentName: byFormula.name };
  }

  return { componentCode: rule.code, componentName: rule.name };
}

const STATUS_TABS = ['all', 'Active', 'Draft', 'Published', 'Retired', 'Inactive'] as const;
const PAY_BASIS_OPTIONS = ['all', 'Monthly', 'Hourly', 'PartTime'] as const;

type LineForm = {
  componentCode: string;
  componentName: string;
  lineType: string;
  formulaReference: string;
  fixedAmount: string;
  percentOfBase: string;
  percentBase: string;
  sortOrder: string;
};

function lineMatchesDeduction(line: LineForm, item: DeductionPickItem): boolean {
  const code = line.componentCode.trim().toUpperCase();
  const formula = line.formulaReference.trim().toUpperCase();
  const pick = item.code.toUpperCase();
  const pickKey = item.pickKey.toUpperCase();
  return code === pick || code === pickKey || formula === pickKey || formula === pick;
}

type FormState = {
  code: string;
  name: string;
  description: string;
  countryCode: string;
  employeeCategory: string;
  eligibleEmployeeCategories: string[];
  salaryBasis: string;
  effectiveFrom: string;
  effectiveTo: string;
  notes: string;
  lines: LineForm[];
};

const EMPTY_LINE: LineForm = {
  componentCode: '',
  componentName: '',
  lineType: 'Fixed',
  formulaReference: '',
  fixedAmount: '',
  percentOfBase: '',
  percentBase: 'Basic',
  sortOrder: '0',
};

function emptyForm(countryCode = 'IN'): FormState {
  return {
    code: '',
    name: '',
    description: '',
    countryCode,
    employeeCategory: '',
    eligibleEmployeeCategories: [],
    salaryBasis: 'Monthly',
    effectiveFrom: '',
    effectiveTo: '',
    notes: '',
    lines: [{ ...EMPTY_LINE }],
  };
}

function toggleCategory(selected: string[], code: string): string[] {
  if (code === GLOBAL_PAYROLL_ALL_EMPLOYEES) {
    // "All Employees" is exclusive: it replaces specific categories, and toggling it off clears.
    return selected.includes(code) ? [] : [code];
  }
  const withoutWildcard = selected.filter((c) => c !== GLOBAL_PAYROLL_ALL_EMPLOYEES);
  return withoutWildcard.includes(code)
    ? withoutWildcard.filter((c) => c !== code)
    : [...withoutWildcard, code];
}

function toNum(value: string): number | null {
  if (!value.trim()) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function toLines(lines: LineForm[]): SaveSalaryStructureLine[] {
  return lines
    .filter((l) => l.componentCode.trim())
    .map((l, index) => {
      const componentCode = l.componentCode.trim();
      const isStatutory = l.lineType.trim().toLowerCase() === 'statutory';
      // Statutory lines must carry the linked statutory rule code in formulaReference.
      const formulaReference = isStatutory
        ? l.formulaReference.trim() || componentCode
        : l.formulaReference.trim() || null;
      return {
        componentCode,
        componentName: l.componentName.trim() || null,
        lineType: l.lineType,
        formulaReference,
        fixedAmount: toNum(l.fixedAmount),
        percentOfBase: toNum(l.percentOfBase),
        percentBase: l.percentBase.trim() || null,
        sortOrder: toNum(l.sortOrder) ?? index,
      };
    });
}

/** Ensure Statutory lines have a rule link; downgrade unknown codes to Fixed. */
function linkStatutoryLines(lines: LineForm[], statutoryCodes: Set<string>): LineForm[] {
  return lines.map((line) => {
    const code = line.componentCode.trim().toUpperCase();
    if (!code || line.lineType.trim().toLowerCase() !== 'statutory') return line;
    const ref = (line.formulaReference.trim() || line.componentCode.trim()).toUpperCase();
    if (statutoryCodes.has(ref)) {
      return {
        ...line,
        formulaReference: line.formulaReference.trim() || line.componentCode.trim(),
      };
    }
    // Component was marked Statutory but is not a published statutory rule code.
    return { ...line, lineType: 'Fixed', formulaReference: '' };
  });
}

export function SalaryStructuresWorkspacePanel() {
  const workspace = useWorkspaceContext();
  const countryPacks = useGlobalPayrollCountryPacks();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(() => emptyForm());
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [componentsOpen, setComponentsOpen] = useState(false);
  const [statutoryOpen, setStatutoryOpen] = useState(false);
  const [componentSearch, setComponentSearch] = useState('');
  const [statutorySearch, setStatutorySearch] = useState('');

  const selectedPack = countryPacks.data?.find((p) => p.id === workspace.countryPackId);
  const contextCountry = selectedPack?.countryCode;
  const legalEntities = useGlobalPayrollLegalEntities();
  const workspaceLegalEntity = useMemo(
    () =>
      (legalEntities.data ?? []).find((le) => le.id === workspace.legalEntityId) ?? null,
    [legalEntities.data, workspace.legalEntityId],
  );

  const [categoryFilter, setCategoryFilter] = useState('all');
  const [payBasisFilter, setPayBasisFilter] = useState('all');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  // One scoped list call (country + LE). Search / category filter client-side so we
  // do not double-fetch the heavy salary-structure list (Remote UAT timeouts).
  const listParams = useMemo(
    () => ({
      countryCode: contextCountry || undefined,
      legalEntityId: workspace.legalEntityId || undefined,
    }),
    [contextCountry, workspace.legalEntityId],
  );

  const summary = useGlobalPayrollSalaryStructureSummary();
  const structures = useGlobalPayrollSalaryStructures(listParams);
  const countries = useGlobalPayrollCountries();
  const editing = useGlobalPayrollSalaryStructure(formOpen ? editingId : null);
  const save = useSaveGlobalPayrollSalaryStructure();
  const createVersion = useCreateSalaryStructureVersion();
  const publish = usePublishSalaryStructure();
  const retire = useRetireSalaryStructure();
  const seedUae = useSeedUaeSalaryStructures();
  const isEditingPublished = Boolean(
    editingId &&
      (editing.data?.currentVersion?.isImmutable ||
        editing.data?.currentVersion?.status === 'Published' ||
        editing.data?.status === 'Published'),
  );
  const catalogCountry = form.countryCode || contextCountry || undefined;
  const componentsCatalog = useGlobalPayrollComponents(
    { countryCode: catalogCountry },
    { enabled: formOpen },
  );
  const statutoryCatalog = useGlobalPayrollStatutoryRules(
    formOpen ? { countryCode: catalogCountry } : undefined,
  );

  const selectableComponents = useMemo(() => {
    const rows = componentsCatalog.data ?? [];
    return rows.filter(
      (row) => isSelectableEarningComponent(row) && isSelectableComponentStatus(row.status),
    );
  }, [componentsCatalog.data]);

  const selectableStatutoryRules = useMemo(() => {
    const rows = statutoryCatalog.data ?? [];
    // Deduplicate by rule code (seed/demo can leave multiple status rows).
    const byCode = new Map<string, GlobalPayrollStatutoryRuleListItem>();
    for (const row of rows) {
      if (!isSelectableStatutoryStatus(row.status)) continue;
      const key = row.code.trim().toUpperCase();
      const existing = byCode.get(key);
      if (!existing) {
        byCode.set(key, row);
        continue;
      }
      const rank = (status: string) => {
        const s = status.trim().toLowerCase();
        if (s === 'published' || s === 'active') return 2;
        if (s === 'draft') return 1;
        return 0;
      };
      if (rank(row.status) > rank(existing.status)) byCode.set(key, row);
    }
    return [...byCode.values()].sort((a, b) => a.code.localeCompare(b.code));
  }, [statutoryCatalog.data]);

  const selectableDeductionItems = useMemo(() => {
    const components = (componentsCatalog.data ?? []).filter((row) =>
      isSelectableComponentStatus(row.status),
    );
    const coveredComponentCodes = new Set<string>();
    const items: DeductionPickItem[] = [];

    for (const rule of selectableStatutoryRules) {
      const linked = resolveStatutoryLinkedComponent(rule, components);
      coveredComponentCodes.add(linked.componentCode.toUpperCase());
      items.push({
        id: rule.id,
        pickKey: rule.code,
        code: linked.componentCode,
        name: rule.name,
        badge: rule.ruleType || 'Statutory',
        lineType: 'Statutory',
        formulaReference: rule.code,
        kind: 'rule',
      });
    }

    for (const component of components) {
      if (!isStructureDeductionComponent(component)) continue;
      const codeKey = component.code.toUpperCase();
      if (coveredComponentCodes.has(codeKey)) continue;
      coveredComponentCodes.add(codeKey);
      const formulaRef = (component.formulaReference ?? '').trim();
      const category = component.category.trim().toLowerCase();
      const isStatutoryCategory = category === 'statutory';
      items.push({
        id: component.id,
        pickKey: component.code,
        code: component.code,
        name: component.name,
        badge: component.category,
        lineType: isStatutoryCategory
          ? 'Statutory'
          : formulaRef
            ? 'Formula'
            : 'Fixed',
        formulaReference: formulaRef || (isStatutoryCategory ? component.code : ''),
        kind: 'component',
      });
    }

    return items.sort((a, b) => a.code.localeCompare(b.code) || a.pickKey.localeCompare(b.pickKey));
  }, [componentsCatalog.data, selectableStatutoryRules]);

  const selectedComponentCodes = useMemo(() => {
    const catalogCodes = new Set(selectableComponents.map((row) => row.code.toUpperCase()));
    return new Set(
      form.lines
        .map((line) => line.componentCode.trim().toUpperCase())
        .filter((code) => code && catalogCodes.has(code)),
    );
  }, [form.lines, selectableComponents]);

  const selectedDeductionKeys = useMemo(() => {
    return new Set(
      selectableDeductionItems
        .filter((item) => form.lines.some((line) => lineMatchesDeduction(line, item)))
        .map((item) => item.pickKey.toUpperCase()),
    );
  }, [form.lines, selectableDeductionItems]);

  const selectedComponents = useMemo(
    () =>
      selectableComponents.filter((row) => selectedComponentCodes.has(row.code.toUpperCase())),
    [selectableComponents, selectedComponentCodes],
  );

  const selectedDeductionItems = useMemo(
    () =>
      selectableDeductionItems.filter((item) =>
        selectedDeductionKeys.has(item.pickKey.toUpperCase()),
      ),
    [selectableDeductionItems, selectedDeductionKeys],
  );

  const visibleComponents = useMemo(() => {
    const query = componentSearch.trim().toLowerCase();
    if (!query) return selectableComponents;
    return selectableComponents.filter(
      (row) =>
        row.code.toLowerCase().includes(query) ||
        row.name.toLowerCase().includes(query) ||
        row.category.toLowerCase().includes(query),
    );
  }, [componentSearch, selectableComponents]);

  const visibleDeductionItems = useMemo(() => {
    const query = statutorySearch.trim().toLowerCase();
    if (!query) return selectableDeductionItems;
    return selectableDeductionItems.filter(
      (item) =>
        item.code.toLowerCase().includes(query) ||
        item.pickKey.toLowerCase().includes(query) ||
        item.name.toLowerCase().includes(query) ||
        item.badge.toLowerCase().includes(query),
    );
  }, [statutorySearch, selectableDeductionItems]);

  const scopedRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (structures.data ?? []).filter((row) => {
      if (categoryFilter !== 'all') {
        const cats = row.eligibleEmployeeCategories?.length
          ? row.eligibleEmployeeCategories
          : row.employeeCategory
            ? [row.employeeCategory]
            : [];
        if (
          cats.length > 0 &&
          !cats.some((c) => c.toLowerCase() === categoryFilter.toLowerCase())
        ) {
          return false;
        }
      }
      if (!q) return true;
      return (
        row.code.toLowerCase().includes(q) ||
        row.name.toLowerCase().includes(q) ||
        (row.description ?? '').toLowerCase().includes(q)
      );
    });
  }, [structures.data, search, categoryFilter]);

  const statusCounts = useMemo(() => {
    const rows = structures.data ?? [];
    const counts: Record<string, number> = { all: rows.length };
    for (const status of ['Active', 'Draft', 'Published'] as const) {
      counts[status] = rows.filter(
        (row) => row.status.toLowerCase() === status.toLowerCase(),
      ).length;
    }
    return counts;
  }, [structures.data]);

  const categoryTabs = useMemo(
    () =>
      STATUS_TABS.map((key) => ({
        key,
        label: key === 'all' ? 'All' : key,
        count: statusCounts[key] ?? 0,
      })),
    [statusCounts],
  );

  const summaryItems = useMemo(
    () => [
      {
        key: 'total',
        label: 'Total Structures',
        value: summary.isLoading
          ? '…'
          : (summary.data?.totalStructures ?? statusCounts.all ?? 0),
        tone: 'primary' as const,
        icon: Layers,
      },
      {
        key: 'draft',
        label: 'Draft',
        value: summary.isLoading ? '…' : (summary.data?.draftStructures ?? 0),
        tone: 'warning' as const,
        icon: FileEdit,
      },
      {
        key: 'published',
        label: 'Published',
        value: summary.isLoading ? '…' : (summary.data?.publishedStructures ?? 0),
        tone: 'success' as const,
        icon: CheckCircle2,
      },
      {
        key: 'active',
        label: 'Active',
        value: summary.isLoading ? '…' : (summary.data?.activeStructures ?? 0),
        tone: 'primary' as const,
        icon: CheckCircle2,
      },
    ],
    [summary.data, summary.isLoading, statusCounts],
  );

  useEffect(() => {
    setPage(1);
  }, [workspace.legalEntityId, workspace.organizationId, contextCountry, categoryFilter, search]);

  useEffect(() => {
    if (!formOpen) return;
    if (!editingId) {
      setForm(emptyForm(contextCountry || 'IN'));
      setError(null);
      return;
    }
    const detail = editing.data;
    if (!detail) return;
    const v = detail.currentVersion;
    setForm({
      code: detail.code,
      name: detail.name,
      description: detail.description ?? '',
      countryCode: detail.countryCode,
      employeeCategory: detail.employeeCategory ?? '',
      eligibleEmployeeCategories: detail.eligibleEmployeeCategories?.length
        ? [...detail.eligibleEmployeeCategories]
        : detail.employeeCategory
          ? [detail.employeeCategory]
          : [],
      salaryBasis: detail.salaryBasis ?? 'Monthly',
      effectiveFrom: v?.effectiveFrom?.slice(0, 10) ?? '',
      effectiveTo: v?.effectiveTo?.slice(0, 10) ?? '',
      notes: v?.notes ?? '',
      lines:
        (v?.lines ?? []).length > 0
          ? (v?.lines ?? []).map((l) => ({
              componentCode: l.componentCode,
              componentName: l.componentName ?? '',
              lineType: l.lineType,
              formulaReference: l.formulaReference ?? '',
              fixedAmount: l.fixedAmount != null ? String(l.fixedAmount) : '',
              percentOfBase: l.percentOfBase != null ? String(l.percentOfBase) : '',
              percentBase: l.percentBase ?? '',
              sortOrder: String(l.sortOrder),
            }))
          : [{ ...EMPTY_LINE }],
    });
    setError(null);
  }, [formOpen, editingId, editing.data, contextCountry]);

  function patch<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function normalizeLines(lines: LineForm[]): LineForm[] {
    const next = lines.filter((line) => line.componentCode.trim());
    return next.length > 0
      ? next.map((line, index) => ({ ...line, sortOrder: String(index + 1) }))
      : [{ ...EMPTY_LINE }];
  }

  function toggleComponentSelection(component: GlobalPayrollComponentListItem) {
    const code = component.code.toUpperCase();
    setForm((prev) => {
      const exists = prev.lines.some(
        (line) => line.componentCode.trim().toUpperCase() === code,
      );
      if (exists) {
        return {
          ...prev,
          lines: normalizeLines(
            prev.lines.filter((line) => line.componentCode.trim().toUpperCase() !== code),
          ),
        };
      }
      const base = prev.lines.filter((line) => line.componentCode.trim());
      return {
        ...prev,
        lines: normalizeLines([
          ...base,
          {
            ...EMPTY_LINE,
            componentCode: component.code,
            componentName: component.name,
            lineType: 'Fixed',
            sortOrder: String(base.length + 1),
          },
        ]),
      };
    });
  }

  function toggleDeductionSelection(item: DeductionPickItem) {
    setForm((prev) => {
      const exists = prev.lines.some((line) => lineMatchesDeduction(line, item));
      if (exists) {
        return {
          ...prev,
          lines: normalizeLines(
            prev.lines.filter((line) => !lineMatchesDeduction(line, item)),
          ),
        };
      }
      const base = prev.lines.filter((line) => line.componentCode.trim());
      return {
        ...prev,
        lines: normalizeLines([
          ...base,
          {
            ...EMPTY_LINE,
            componentCode: item.code,
            componentName: item.name,
            lineType: item.lineType,
            formulaReference: item.formulaReference,
            sortOrder: String(base.length + 1),
          },
        ]),
      };
    });
  }

  const statutoryRuleCodes = useMemo(
    () =>
      new Set(selectableStatutoryRules.map((row) => row.code.trim().toUpperCase()).filter(Boolean)),
    [selectableStatutoryRules],
  );

  function buildPayload(lines = form.lines): SaveGlobalPayrollSalaryStructure {
    const categories = form.eligibleEmployeeCategories;
    const linkedLines = linkStatutoryLines(lines, statutoryRuleCodes);
    return {
      id: editingId,
      code: form.code.trim(),
      name: form.name.trim(),
      description: form.description.trim() || null,
      countryCode: form.countryCode,
      employeeCategory: categories[0] ?? (form.employeeCategory.trim() || null),
      eligibleEmployeeCategories: categories,
      salaryBasis: form.salaryBasis.trim() || null,
      effectiveFrom: form.effectiveFrom || null,
      effectiveTo: form.effectiveTo || null,
      notes: form.notes.trim() || null,
      lines: toLines(linkedLines),
    };
  }

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm(contextCountry || 'IN'));
    setComponentSearch('');
    setStatutorySearch('');
    setComponentsOpen(false);
    setStatutoryOpen(false);
    setFormOpen(true);
  }

  function openEdit(id: string) {
    setEditingId(id);
    setComponentSearch('');
    setStatutorySearch('');
    setComponentsOpen(false);
    setStatutoryOpen(false);
    setFormOpen(true);
  }

  async function onSave() {
    setError(null);
    setMessage(null);
    if (!form.code.trim() || !form.name.trim()) {
      setError('Code and name are required.');
      return;
    }
    const payloadLines = toLines(form.lines);
    if (payloadLines.length === 0) {
      setError('Select at least one Global Component or add a structure line.');
      return;
    }
    const clientErrors = validateStructureLinesClient(form.lines);
    if (clientErrors.length > 0) {
      setError(clientErrors.join(' '));
      return;
    }
    try {
      if (editingId && isEditingPublished) {
        await createVersion.mutateAsync({ id: editingId, payload: {} });
      }
      // Keep local form in sync with linked statutory rule codes.
      const linkedLines = linkStatutoryLines(form.lines, statutoryRuleCodes);
      setForm((prev) => ({ ...prev, lines: linkedLines }));
      const saved = await save.mutateAsync(buildPayload(linkedLines));
      setMessage(
        isEditingPublished
          ? `Saved changes to a new draft of ${saved.name}. Click Publish when ready.`
          : `Saved ${saved.name}.`,
      );
      setEditingId(saved.id);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function onPublish() {
    setError(null);
    setMessage(null);
    if (!form.code.trim() || !form.name.trim()) {
      setError('Code and name are required.');
      return;
    }
    const payloadLines = toLines(form.lines);
    if (payloadLines.length === 0) {
      setError('Select at least one Global Component or add a structure line.');
      return;
    }
    const clientErrors = validateStructureLinesClient(form.lines);
    if (clientErrors.length > 0) {
      setError(clientErrors.join(' '));
      return;
    }
    try {
      // Publish accepts the form as-is: version (if needed) → save → publish.
      if (editingId && isEditingPublished) {
        await createVersion.mutateAsync({ id: editingId, payload: {} });
      }
      // Keep local form in sync with linked statutory rule codes.
      const linkedLines = linkStatutoryLines(form.lines, statutoryRuleCodes);
      setForm((prev) => ({ ...prev, lines: linkedLines }));
      const saved = await save.mutateAsync(buildPayload(linkedLines));
      setEditingId(saved.id);
      const pub = await publish.mutateAsync(saved.id);
      setMessage(`Published ${pub.code} (${pub.currentVersionLabel}) — version is now immutable.`);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function onRetire(id: string, code: string) {
    setError(null);
    setMessage(null);
    try {
      await retire.mutateAsync(id);
      setMessage(`Retired salary structure ${code} safely (historical versions preserved).`);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function onSeedUaeStructures() {
    setError(null);
    setMessage(null);
    try {
      const res = await seedUae.mutateAsync();
      setMessage(
        `UAE Salary Structures ready (${res.totalInCatalog} canonical): ${res.createdCount} created, ${res.updatedCount} updated, ${res.skippedCount} preserved.`,
      );
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <div className="flex h-full min-h-[420px] flex-col gap-3">
      {message ? (
        <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm">
          {message}
        </p>
      ) : null}
      {(summary.isError || structures.isError || error) && (
        <p className="rounded-lg border border-red-400/70 bg-red-950 px-3 py-2 text-sm font-medium text-red-50">
          {error ||
            (summary.isError
              ? getErrorMessage(summary.error)
              : getErrorMessage(structures.error))}
        </p>
      )}

      {(() => {
        const isRowActive = (status?: string | null) => {
          const s = (status || '').toLowerCase();
          return s !== 'inactive' && s !== 'archived' && s !== 'retired';
        };
        const allRows = scopedRows.filter((row) => {
          if (statusFilter === 'Active' && !isRowActive(row.status)) return false;
          if (statusFilter === 'Inactive' && isRowActive(row.status)) return false;
          if (statusFilter === 'Draft' && row.status.toLowerCase() !== 'draft') return false;
          if (statusFilter === 'Published' && row.status.toLowerCase() !== 'published') return false;
          if (statusFilter === 'Retired' && row.status.toLowerCase() !== 'retired') return false;
          if (
            payBasisFilter !== 'all' &&
            (row.salaryBasis ?? 'Monthly').toLowerCase() !== payBasisFilter.toLowerCase()
          ) {
            return false;
          }
          return true;
        });
        const totalPages = Math.max(1, Math.ceil(allRows.length / PAGE_SIZE));
        const safePage = Math.min(page, totalPages);
        const startIdx = (safePage - 1) * PAGE_SIZE;
        const pageRows = allRows.slice(startIdx, startIdx + PAGE_SIZE);

        return (
          <section className="rounded-2xl border bg-card">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div>
                <h2 className="text-base font-semibold tracking-tight">Salary Structures</h2>
                <p className="text-xs text-muted-foreground">
                  Configure versioned salary structures, formula mappings, statutory rules, and employer liabilities.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {contextCountry?.toUpperCase() === 'AE' && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={seedUae.isPending}
                    onClick={() => void onSeedUaeStructures()}
                  >
                    <Sparkles className="mr-1.5 size-4" />
                    {seedUae.isPending ? 'Seeding UAE…' : 'Seed 7 UAE Structures'}
                  </Button>
                )}
                <Button
                  type="button"
                  className="bg-primary text-primary-foreground hover:bg-primary/90"
                  onClick={openCreate}
                >
                  <Plus className="mr-1.5 size-4" />
                  Create Structure
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t px-5 py-3">
              <div className="relative min-w-[220px] flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search structures..."
                  className="h-9 pl-9"
                />
              </div>
              <Select
                value={categoryFilter}
                onValueChange={(v) => {
                  setCategoryFilter(v);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-9 w-[170px]">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {GLOBAL_PAYROLL_STRUCTURE_CATEGORY_OPTIONS.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={payBasisFilter}
                onValueChange={(v) => {
                  setPayBasisFilter(v);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-9 w-[140px]">
                  <SelectValue placeholder="Pay Basis" />
                </SelectTrigger>
                <SelectContent>
                  {PAY_BASIS_OPTIONS.map((basis) => (
                    <SelectItem key={basis} value={basis}>
                      {basis === 'all' ? 'All Pay Basis' : basis}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={statusFilter}
                onValueChange={(v) => {
                  setStatusFilter(v as (typeof STATUS_TABS)[number]);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-9 w-[140px]">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="Draft">Draft</SelectItem>
                  <SelectItem value="Published">Published</SelectItem>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Retired">Retired</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[1020px] text-sm">
                <thead className="border-y bg-muted/40 text-left text-xs text-muted-foreground">
                  <tr>
                    {[
                      '#',
                      'Code',
                      'Structure Name',
                      'Country / Entity',
                      'Pay Basis',
                      'Components',
                      'Assigned',
                      'Status',
                      'Actions',
                    ].map(
                      (heading) => (
                        <th key={heading} className="px-3 py-2.5 font-medium">
                          {heading}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {structures.isLoading ? (
                    <tr>
                      <td colSpan={9} className="px-3 py-10 text-center text-sm text-muted-foreground">
                        Loading salary structures…
                      </td>
                    </tr>
                  ) : structures.isError || summary.isError ? (
                    <tr>
                      <td colSpan={9} className="px-3 py-10 text-center">
                        <p className="text-sm font-medium text-destructive">
                          Could not load salary structures
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {getErrorMessage(structures.error || summary.error) ||
                            'API request failed. Confirm Hrms.Api is running on port 5112, then retry.'}
                        </p>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="mt-3"
                          onClick={() => {
                            void structures.refetch();
                            void summary.refetch();
                          }}
                        >
                          Retry
                        </Button>
                      </td>
                    </tr>
                  ) : pageRows.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-3 py-10 text-center text-sm text-muted-foreground">
                        No salary structures match these filters.
                      </td>
                    </tr>
                  ) : (
                    pageRows.map((row, index) => {
                      const compNames = row.componentNames ?? [];
                      const isRetired = row.status.toLowerCase() === 'retired';
                      const isPublished = row.status.toLowerCase() === 'published';

                      return (
                        <tr
                          key={row.id}
                          className="border-b last:border-0 hover:bg-muted/20 transition-colors"
                        >
                          <td className="px-3 py-3 text-muted-foreground tabular-nums">
                            {startIdx + index + 1}
                          </td>
                          <td className="px-3 py-3 font-mono text-xs font-semibold whitespace-nowrap">
                            {row.code}
                          </td>
                          <td className="px-3 py-3">
                            <div className="font-medium">{row.name}</div>
                            {row.effectiveFrom ? (
                              <div className="text-[11px] text-muted-foreground">
                                Eff. {formatShortDate(row.effectiveFrom)}
                                {row.effectiveTo ? ` – ${formatShortDate(row.effectiveTo)}` : ''}
                              </div>
                            ) : null}
                          </td>
                          <td className="px-3 py-3 text-xs text-muted-foreground">
                            {(() => {
                              const workspaceLe =
                                workspaceLegalEntity &&
                                workspaceLegalEntity.countryCode.toUpperCase() ===
                                  row.countryCode.toUpperCase()
                                  ? workspaceLegalEntity
                                  : null;
                              const currencyCode = workspaceLe
                                ? workspaceLe.currencyCode
                                : row.currencyCode;
                              const entityName = workspaceLe
                                ? workspaceLe.name
                                : row.legalEntityName;
                              return (
                                <>
                                  <div className="whitespace-nowrap">
                                    {/* Flag emoji alone: on Windows it falls back to "IN", so don't also print the code. */}
                                    <span aria-hidden="true">{countryFlagEmoji(row.countryCode)}</span>
                                    <span className="sr-only">{row.countryCode}</span>
                                    {currencyCode ? ` · ${currencyCode}` : ''}
                                  </div>
                                  {entityName ? (
                                    <div className="max-w-[180px] truncate text-[11px]">
                                      {entityName}
                                    </div>
                                  ) : null}
                                </>
                              );
                            })()}
                          </td>
                          <td className="px-3 py-3 text-xs whitespace-nowrap text-muted-foreground">
                            {row.salaryBasis || 'Monthly'}
                          </td>
                          <td className="px-3 py-3">
                            <StructureComponentPills
                              names={compNames}
                              fallbackCount={row.lineCount}
                              title={row.name}
                            />
                          </td>
                          <td className="px-3 py-3 text-xs tabular-nums text-muted-foreground">
                            {row.employeeCount ?? 0}
                          </td>
                          <td className="px-3 py-3">
                            <span
                              className={
                                isPublished
                                  ? 'inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800'
                                  : isRetired
                                    ? 'inline-flex items-center rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700'
                                    : 'inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800'
                              }
                            >
                              {row.status}
                            </span>
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex items-center gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-muted-foreground hover:text-foreground"
                                title={`View ${row.code}`}
                                onClick={() => openEdit(row.id)}
                              >
                                <Eye className="size-4" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-muted-foreground hover:text-foreground"
                                title={isPublished ? `Create New Version of ${row.code}` : `Edit Draft ${row.code}`}
                                onClick={() => openEdit(row.id)}
                              >
                                <Pencil className="size-4" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-muted-foreground hover:text-foreground"
                                title={`Clone ${row.code}`}
                                onClick={() => {
                                  openEdit(row.id);
                                  setEditingId(null);
                                  setForm((prev) => ({
                                    ...prev,
                                    code: `${row.code}-COPY`,
                                    name: `${row.name} (Copy)`,
                                  }));
                                }}
                              >
                                <Copy className="size-4" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-muted-foreground hover:text-amber-700"
                                title={
                                  (row.employeeCount ?? 0) > 0
                                    ? `Cannot retire: ${row.employeeCount} employee(s) assigned`
                                    : `Retire ${row.code}`
                                }
                                disabled={isRetired || (row.employeeCount ?? 0) > 0 || retire.isPending}
                                onClick={() => void onRetire(row.id, row.code)}
                              >
                                <Archive className="size-4" />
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

            {allRows.length > PAGE_SIZE ? (
              <div className="flex items-center justify-between border-t px-5 py-3 text-xs text-muted-foreground">
                <span>
                  Showing {startIdx + 1}–{Math.min(startIdx + PAGE_SIZE, allRows.length)} of{' '}
                  {allRows.length} structures
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <span>
                    Page {safePage} of {totalPages}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                  </Button>
                </div>
              </div>
            ) : null}
          </section>
        );
      })()}

      <Sheet open={formOpen} onOpenChange={setFormOpen}>
        <SheetContent className="flex w-full flex-col gap-0 overflow-y-auto sm:max-w-2xl">
          <SheetHeader>
            <SheetTitle>
              {editingId ? 'Edit salary structure' : 'Add salary structure'}
            </SheetTitle>
            <SheetDescription>
              Select earnings components and deductions for this salary structure, then save.
            </SheetDescription>
          </SheetHeader>

          <div className="flex flex-1 flex-col gap-4 px-6 py-5">
            {error ? (
              <div className="rounded-lg border border-red-400/70 bg-red-950 px-3 py-2 text-xs font-medium text-red-50">
                {error}
              </div>
            ) : null}
            {message ? (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
                {message}
              </div>
            ) : null}
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Code">
                <Input value={form.code} onChange={(e) => patch('code', e.target.value)} />
              </Field>
              <Field label="Name">
                <Input value={form.name} onChange={(e) => patch('name', e.target.value)} />
              </Field>
              <Field label="Country">
                <Select value={form.countryCode} onValueChange={(v) => patch('countryCode', v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(countries.data ?? []).map((c) => (
                      <SelectItem key={c.code} value={c.code}>
                        {c.code} — {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Eligible employee categories">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      className="h-9 w-full justify-between text-xs font-normal"
                    >
                      <span className="truncate">
                        {form.eligibleEmployeeCategories.length > 0
                          ? form.eligibleEmployeeCategories.join(', ')
                          : 'Select categories'}
                      </span>
                      <ChevronDown className="h-3.5 w-3.5 opacity-60" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-64 p-2" align="start">
                    <div className="max-h-56 space-y-1 overflow-y-auto">
                      {GLOBAL_PAYROLL_STRUCTURE_CATEGORY_OPTIONS.map((cat) => {
                        const checked = form.eligibleEmployeeCategories.includes(cat);
                        return (
                          <button
                            key={cat}
                            type="button"
                            className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-xs hover:bg-muted"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                eligibleEmployeeCategories: toggleCategory(
                                  prev.eligibleEmployeeCategories,
                                  cat,
                                ),
                                employeeCategory:
                                  toggleCategory(prev.eligibleEmployeeCategories, cat)[0] ?? '',
                              }))
                            }
                          >
                            <span
                              className={cn(
                                'flex h-4 w-4 items-center justify-center rounded border',
                                checked ? 'border-primary bg-primary text-primary-foreground' : '',
                              )}
                            >
                              {checked ? <Check className="h-3 w-3" /> : null}
                            </span>
                            {cat}
                          </button>
                        );
                      })}
                    </div>
                    {form.eligibleEmployeeCategories.length === 0 ? (
                      <p className="mt-2 text-[10px] text-amber-700">
                        No categories mapped — assignments will show a warning.
                      </p>
                    ) : null}
                  </PopoverContent>
                </Popover>
              </Field>
              <Field label="Salary basis">
                <Input
                  value={form.salaryBasis}
                  onChange={(e) => patch('salaryBasis', e.target.value)}
                />
              </Field>
              <Field label="Effective from">
                <Input
                  type="date"
                  value={form.effectiveFrom}
                  onChange={(e) => patch('effectiveFrom', e.target.value)}
                />
              </Field>
            </div>

            <div className="space-y-2">
              <Label>
                Components
                <span className="text-destructive"> *</span>
              </Label>
              <p className="text-[11px] text-muted-foreground">
                Multi-select from Global Components (earnings / allowances) for {form.countryCode || 'the selected country'}.
              </p>
              <Popover open={componentsOpen} onOpenChange={setComponentsOpen}>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-9 w-full justify-between font-normal"
                  >
                    <span className="truncate text-left">
                      {selectedComponents.length === 0
                        ? 'Select components'
                        : selectedComponents.length === 1
                          ? `${selectedComponents[0]?.code} — ${selectedComponents[0]?.name}`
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
                    {componentsCatalog.isLoading && (
                      <p className="px-2 py-2 text-sm text-muted-foreground">Loading components…</p>
                    )}
                    {!componentsCatalog.isLoading && selectableComponents.length === 0 && (
                      <p className="px-2 py-2 text-sm text-muted-foreground">
                        No Global Components for this country yet.
                      </p>
                    )}
                    {!componentsCatalog.isLoading &&
                      selectableComponents.length > 0 &&
                      visibleComponents.length === 0 && (
                        <p className="px-2 py-2 text-sm text-muted-foreground">
                          Nothing matches this search.
                        </p>
                      )}
                    {visibleComponents.map((item) => {
                      const selected = selectedComponentCodes.has(item.code.toUpperCase());
                      return (
                        <button
                          key={item.id}
                          type="button"
                          className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted"
                          onClick={() => toggleComponentSelection(item)}
                        >
                          <Check
                            className={cn(
                              'size-4 shrink-0',
                              selected ? 'opacity-100' : 'opacity-0',
                            )}
                          />
                          <span className="min-w-0 flex-1 truncate">
                            {item.code} — {item.name}
                          </span>
                          <span className="shrink-0 text-[10px] text-muted-foreground">
                            {item.category}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </PopoverContent>
              </Popover>
              {selectedComponents.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {selectedComponents.map((item) => (
                    <span
                      key={item.id}
                      className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs"
                    >
                      {item.code}
                      <button
                        type="button"
                        aria-label={`Remove ${item.name}`}
                        className="rounded-full p-0.5 hover:bg-background"
                        onClick={() => toggleComponentSelection(item)}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label>Deductions</Label>
              <p className="text-[11px] text-muted-foreground">
                Multi-select statutory rules and configured employee deductions for{' '}
                {form.countryCode || 'the selected country'}.
              </p>
              <Popover open={statutoryOpen} onOpenChange={setStatutoryOpen}>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-9 w-full justify-between font-normal"
                  >
                    <span className="truncate text-left">
                      {selectedDeductionItems.length === 0
                        ? 'Select deductions'
                        : selectedDeductionItems.length === 1
                          ? `${selectedDeductionItems[0]?.code} — ${selectedDeductionItems[0]?.name}`
                          : `${selectedDeductionItems.length} deductions selected`}
                    </span>
                    <ChevronDown className="size-4 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] p-2">
                  <Input
                    value={statutorySearch}
                    onChange={(event) => setStatutorySearch(event.target.value)}
                    placeholder="Search deductions"
                    className="mb-2"
                  />
                  <div className="max-h-72 space-y-0.5 overflow-y-auto">
                    {(statutoryCatalog.isLoading || componentsCatalog.isLoading) && (
                      <p className="px-2 py-2 text-sm text-muted-foreground">
                        Loading deductions…
                      </p>
                    )}
                    {!statutoryCatalog.isLoading &&
                      !componentsCatalog.isLoading &&
                      selectableDeductionItems.length === 0 && (
                      <p className="px-2 py-2 text-sm text-muted-foreground">
                        No deductions configured for this country yet.
                      </p>
                    )}
                    {!statutoryCatalog.isLoading &&
                      !componentsCatalog.isLoading &&
                      selectableDeductionItems.length > 0 &&
                      visibleDeductionItems.length === 0 && (
                        <p className="px-2 py-2 text-sm text-muted-foreground">
                          Nothing matches this search.
                        </p>
                      )}
                    {visibleDeductionItems.map((item) => {
                      const selected = selectedDeductionKeys.has(item.pickKey.toUpperCase());
                      return (
                        <button
                          key={`${item.kind}-${item.id}`}
                          type="button"
                          className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted"
                          onClick={() => toggleDeductionSelection(item)}
                        >
                          <Check
                            className={cn(
                              'size-4 shrink-0',
                              selected ? 'opacity-100' : 'opacity-0',
                            )}
                          />
                          <span className="min-w-0 flex-1 truncate">
                            {item.code}
                            {item.kind === 'rule' && item.pickKey.toUpperCase() !== item.code.toUpperCase()
                              ? ` (${item.pickKey})`
                              : ''}{' '}
                            — {item.name}
                          </span>
                          <span className="shrink-0 text-[10px] text-muted-foreground">
                            {item.badge}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </PopoverContent>
              </Popover>
              {selectedDeductionItems.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {selectedDeductionItems.map((item) => (
                    <span
                      key={`${item.kind}-${item.id}`}
                      className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs"
                    >
                      {item.code}
                      <button
                        type="button"
                        aria-label={`Remove ${item.name}`}
                        className="rounded-full p-0.5 hover:bg-background"
                        onClick={() => toggleDeductionSelection(item)}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

          </div>

          <SheetFooter className="border-t px-6 py-4 gap-2 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={
                publish.isPending || save.isPending || createVersion.isPending
              }
              onClick={() => void onPublish()}
            >
              <Send className="mr-1.5 size-3.5" />
              {publish.isPending || save.isPending || createVersion.isPending
                ? 'Publishing…'
                : 'Publish'}
            </Button>
            <Button
              type="button"
              className="bg-primary text-primary-foreground hover:bg-primary/90"
              disabled={save.isPending || createVersion.isPending || publish.isPending}
              onClick={() => void onSave()}
            >
              {save.isPending || createVersion.isPending ? 'Saving…' : 'Save Changes'}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}

function StructureComponentPills({
  names,
  fallbackCount,
  title,
}: {
  names: string[];
  fallbackCount: number;
  title: string;
}) {
  const shown = names.slice(0, 4);
  const extra = names.length - shown.length;
  const [open, setOpen] = useState(false);

  if (names.length === 0) {
    return (
      <span className="text-xs text-muted-foreground">
        {fallbackCount > 0 ? `${fallbackCount} component${fallbackCount === 1 ? '' : 's'}` : '—'}
      </span>
    );
  }

  return (
    <>
      <div className="flex flex-wrap gap-1">
        {shown.map((name, idx) => (
          <span
            key={`${name}-${idx}`}
            className="rounded-full bg-sky-50 px-2 py-0.5 text-xs text-sky-700"
          >
            {name}
          </span>
        ))}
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
                  <span
                    key={`${name}-${index}`}
                    className="rounded-full bg-sky-50 px-2 py-0.5 text-xs text-sky-700"
                  >
                    {name}
                  </span>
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
              <SheetDescription>{names.length} components</SheetDescription>
            </SheetHeader>
            <div className="flex flex-wrap gap-1.5 px-6 py-4">
              {names.map((name, index) => (
                <span
                  key={`${name}-${index}`}
                  className="rounded-full bg-sky-50 px-2.5 py-1 text-xs text-sky-700"
                >
                  {name}
                </span>
              ))}
            </div>
          </SheetContent>
        </Sheet>
      ) : null}
    </>
  );
}
