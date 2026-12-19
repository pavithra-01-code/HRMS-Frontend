import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Columns2,
  Columns3,
  Copy,
  FileText,
  Grid3X3,
  Image as ImageIcon,
  LayoutTemplate,
  Minus,
  MoreVertical,
  MoveVertical,
  Redo2,
  Save,
  Search,
  ShieldCheck,
  Square,
  Table2,
  Trash2,
  Type,
  Undo2,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { toast } from 'sonner';

import { StatusBadge } from '@/components/common/StatusBadge';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { globalPayrollApi } from '@/services/hrms/globalPayroll';
import type {
  GlobalPayrollPayslipField,
  GlobalPayrollPayslipFieldBinding,
  GlobalPayrollPayslipSection,
  GlobalPayrollPayslipTemplateDetail,
  GlobalPayrollPayslipTemplateLayout,
} from '@/services/hrms/globalPayroll';
import { cn } from '@/utils/cn';

import {
  useCreatePayslipTemplateVersion,
  usePreviewPayslipTemplate,
  usePublishPayslipTemplate,
  useSavePayslipTemplate,
  useValidatePayslipTemplate,
} from '../hooks/useGlobalPayroll';
import { createDefaultPayslipLayout } from '../utils/payslipTemplateDefaults';
import { countryFlagEmoji, formatShortDate, templateStatusTone } from '../utils/status';

const LAYOUT_COMPONENTS = [
  { key: 'Custom', label: 'Container / Section', icon: Square },
  { key: 'TwoColumn', label: 'Two Column', icon: Columns2 },
  { key: 'ThreeColumn', label: 'Three Column', icon: Columns3 },
  { key: 'Divider', label: 'Divider', icon: Minus },
  { key: 'Spacer', label: 'Spacer', icon: MoveVertical },
  { key: 'Text', label: 'Text / Label', icon: Type },
  { key: 'Image', label: 'Image / Logo', icon: ImageIcon },
  { key: 'Table', label: 'Table', icon: Table2 },
] as const;

const GROUP_LABELS: Record<string, string> = {
  Company: 'Company Information',
  LegalEntity: 'Company Information',
  Employee: 'Employee Information',
  PayrollRun: 'Payroll Details',
  AttendanceSnapshot: 'Attendance Summary',
  Earnings: 'Earnings',
  EmployeeDeductions: 'Deductions',
  EmployerContributions: 'Employer Contributions',
  PayrollTotals: 'Summary & Totals',
  CountrySpecificFields: 'Country Specific Fields',
};

type Selection =
  | { kind: 'section'; sectionId: string }
  | { kind: 'field'; sectionId: string; fieldId: string }
  | null;

interface PayslipTemplateDesignerPanelProps {
  template: GlobalPayrollPayslipTemplateDetail;
  bindings: GlobalPayrollPayslipFieldBinding[];
  onCloseLibrary?: () => void;
  /** Navigate back (e.g. to Run Payroll). */
  onBack?: () => void;
}

function bindingToken(key: string) {
  const short = key.includes('.') ? key.split('.').slice(1).join('.') : key;
  return `{{${short}}}`;
}

export function PayslipTemplateDesignerPanel({
  template,
  bindings,
  onCloseLibrary,
  onBack,
}: PayslipTemplateDesignerPanelProps) {
  const [layout, setLayout] = useState<GlobalPayrollPayslipTemplateLayout>(
    () => template.layout ?? createDefaultPayslipLayout(),
  );
  const [selection, setSelection] = useState<Selection>(
    template.layout?.sections[0]
      ? { kind: 'section', sectionId: template.layout.sections[0].id }
      : null,
  );
  const [previewValues, setPreviewValues] = useState<Record<string, string>>({});
  const [scenario, setScenario] = useState('Regular');
  const [workspaceTab, setWorkspaceTab] = useState('design');
  const [rightTab, setRightTab] = useState('properties');
  const [paletteSearch, setPaletteSearch] = useState('');
  const [zoom, setZoom] = useState(100);
  const [showGrid, setShowGrid] = useState(true);
  const [history, setHistory] = useState<GlobalPayrollPayslipTemplateLayout[]>([]);
  const [future, setFuture] = useState<GlobalPayrollPayslipTemplateLayout[]>([]);
  const [meta, setMeta] = useState({
    code: template.code,
    name: template.name,
    countryCode: template.countryCode,
    currencyCode: template.currencyCode ?? '',
  });

  const save = useSavePayslipTemplate();
  const createVersion = useCreatePayslipTemplateVersion();
  const validate = useValidatePayslipTemplate();
  const publish = usePublishPayslipTemplate();
  const preview = usePreviewPayslipTemplate();

  const readOnly =
    template.status === 'Published' && !template.versions.some((v) => v.status === 'Draft');

  useEffect(() => {
    setLayout(template.layout ?? createDefaultPayslipLayout());
    setMeta({
      code: template.code,
      name: template.name,
      countryCode: template.countryCode,
      currencyCode: template.currencyCode ?? '',
    });
    setHistory([]);
    setFuture([]);
  }, [template]);

  const bindingsByGroup = useMemo(() => {
    const map = new Map<string, GlobalPayrollPayslipFieldBinding[]>();
    const q = paletteSearch.trim().toLowerCase();
    for (const b of bindings) {
      if (q && !b.label.toLowerCase().includes(q) && !b.key.toLowerCase().includes(q)) continue;
      const groupKey = b.group;
      const list = map.get(groupKey) ?? [];
      list.push(b);
      map.set(groupKey, list);
    }
    return [...map.entries()];
  }, [bindings, paletteSearch]);

  const selectedSection = selection
    ? layout.sections.find((s) => s.id === selection.sectionId)
    : undefined;
  const selectedField =
    selection?.kind === 'field'
      ? selectedSection?.fields.find((f) => f.id === selection.fieldId)
      : undefined;

  function commitLayout(next: GlobalPayrollPayslipTemplateLayout) {
    setHistory((h) => [...h.slice(-29), layout]);
    setFuture([]);
    setLayout(next);
  }

  function undo() {
    setHistory((h) => {
      if (h.length === 0) return h;
      const prev = h[h.length - 1];
      if (prev) {
        setFuture((f) => [layout, ...f]);
        setLayout(prev);
      }
      return h.slice(0, -1);
    });
  }

  function redo() {
    setFuture((f) => {
      if (f.length === 0) return f;
      const [next, ...rest] = f;
      if (next) {
        setHistory((h) => [...h, layout]);
        setLayout(next);
      }
      return rest;
    });
  }

  function reorderSections(from: number, to: number) {
    if (to < 0 || to >= layout.sections.length) return;
    const next = [...layout.sections];
    const [item] = next.splice(from, 1);
    if (!item) return;
    next.splice(to, 0, item);
    commitLayout({ ...layout, sections: next.map((s, i) => ({ ...s, order: i })) });
  }

  function reorderFields(sectionId: string, from: number, to: number) {
    commitLayout({
      ...layout,
      sections: layout.sections.map((section) => {
        if (section.id !== sectionId) return section;
        if (to < 0 || to >= section.fields.length) return section;
        const fields = [...section.fields];
        const [item] = fields.splice(from, 1);
        if (!item) return section;
        fields.splice(to, 0, item);
        return { ...section, fields: fields.map((f, i) => ({ ...f, order: i })) };
      }),
    });
  }

  function addSectionFromComponent(componentKey: string) {
    if (readOnly) return;
    const isTable = componentKey === 'Table';
    const type =
      componentKey === 'TwoColumn' || componentKey === 'ThreeColumn'
        ? 'Custom'
        : componentKey === 'Divider' || componentKey === 'Spacer' || componentKey === 'Text' || componentKey === 'Image'
          ? 'Custom'
          : componentKey === 'Table'
            ? 'Earnings'
            : componentKey;

    const section: GlobalPayrollPayslipSection = {
      id: crypto.randomUUID().replace(/-/g, ''),
      type,
      title:
        componentKey === 'TwoColumn'
          ? 'Two Column'
          : componentKey === 'ThreeColumn'
            ? 'Three Column'
            : componentKey === 'Divider'
              ? 'Divider'
              : componentKey === 'Spacer'
                ? 'Spacer'
                : componentKey === 'Text'
                  ? 'Text / Label'
                  : componentKey === 'Image'
                    ? 'Image / Logo'
                    : isTable
                      ? 'Table'
                      : 'Section',
      visible: true,
      order: layout.sections.length,
      displayType:
        componentKey === 'TwoColumn' || componentKey === 'ThreeColumn'
          ? 'Grid'
          : isTable
            ? 'Table'
            : 'List',
      columns: ['name', 'amount'],
      showTotal: isTable,
      showCurrency: isTable,
      totalLabel: isTable ? 'Total' : null,
      dataSource: isTable ? 'Earnings' : 'None',
      pageBreakBefore: false,
      style: {
        backgroundColor: isTable ? '#E8F1FF' : undefined,
      },
      fields: [],
    };
    commitLayout({ ...layout, sections: [...layout.sections, section] });
    setSelection({ kind: 'section', sectionId: section.id });
    setWorkspaceTab('design');
  }

  function addField(sectionId: string, binding: GlobalPayrollPayslipFieldBinding) {
    if (readOnly) return;
    if (!binding.allowedOnPayslip) {
      toast.error('This binding is sensitive and not allowed on payslips by default.');
      return;
    }
    const field: GlobalPayrollPayslipField = {
      id: crypto.randomUUID().replace(/-/g, ''),
      bindingKey: binding.key,
      label: binding.label,
      order: 0,
      visible: true,
      required: false,
      format: {
        type: binding.dataType,
        decimalPrecision:
          binding.dataType === 'Currency' || binding.dataType === 'Number' ? 2 : null,
        dateFormat: binding.dataType === 'Date' ? 'dd-MMM-yyyy' : null,
        showCurrencySymbol: binding.dataType === 'Currency',
      },
      style: {},
    };
    commitLayout({
      ...layout,
      sections: layout.sections.map((section) => {
        if (section.id !== sectionId) return section;
        return {
          ...section,
          fields: [...section.fields, { ...field, order: section.fields.length }],
        };
      }),
    });
    setSelection({ kind: 'field', sectionId, fieldId: field.id });
  }

  function updateSection(sectionId: string, patch: Partial<GlobalPayrollPayslipSection>) {
    commitLayout({
      ...layout,
      sections: layout.sections.map((s) => (s.id === sectionId ? { ...s, ...patch } : s)),
    });
  }

  function updateField(
    sectionId: string,
    fieldId: string,
    patch: Partial<GlobalPayrollPayslipField>,
  ) {
    commitLayout({
      ...layout,
      sections: layout.sections.map((section) => {
        if (section.id !== sectionId) return section;
        return {
          ...section,
          fields: section.fields.map((f) => (f.id === fieldId ? { ...f, ...patch } : f)),
        };
      }),
    });
  }

  function removeSection(sectionId: string) {
    commitLayout({
      ...layout,
      sections: layout.sections.filter((s) => s.id !== sectionId).map((s, i) => ({ ...s, order: i })),
    });
    setSelection(null);
  }

  function duplicateSection(sectionId: string) {
    const source = layout.sections.find((s) => s.id === sectionId);
    if (!source) return;
    const clone: GlobalPayrollPayslipSection = {
      ...JSON.parse(JSON.stringify(source)),
      id: crypto.randomUUID().replace(/-/g, ''),
      title: `${source.title} Copy`,
      order: layout.sections.length,
      fields: source.fields.map((f) => ({
        ...f,
        id: crypto.randomUUID().replace(/-/g, ''),
      })),
    };
    commitLayout({ ...layout, sections: [...layout.sections, clone] });
    setSelection({ kind: 'section', sectionId: clone.id });
  }

  function removeField(sectionId: string, fieldId: string) {
    commitLayout({
      ...layout,
      sections: layout.sections.map((section) => {
        if (section.id !== sectionId) return section;
        return {
          ...section,
          fields: section.fields.filter((f) => f.id !== fieldId).map((f, i) => ({ ...f, order: i })),
        };
      }),
    });
    setSelection({ kind: 'section', sectionId });
  }

  async function handleSave() {
    try {
      await save.mutateAsync({
        id: template.id,
        payload: {
          id: template.id,
          code: meta.code,
          name: meta.name,
          countryCode: meta.countryCode,
          currencyCode: meta.currencyCode || null,
          organizationId: template.organizationId,
          legalEntityId: template.legalEntityId,
          configurationProfileId: template.configurationProfileId,
          layout,
        },
      });
      toast.success('Draft saved');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleNewVersion() {
    try {
      await createVersion.mutateAsync({
        id: template.id,
        payload: { notes: 'New draft from designer' },
      });
      toast.success('New draft version created');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleValidate() {
    try {
      await handleSave();
      const result = await validate.mutateAsync({ id: template.id });
      if (result.errors.length) toast.error(result.errors[0]);
      else toast.success(result.warnings.length ? 'Validated with warnings' : 'Validated');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handlePublish() {
    try {
      await publish.mutateAsync({
        id: template.id,
        payload: { pinToConfigurationProfile: true },
      });
      toast.success('Template published');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handlePreview(openPdf = false) {
    try {
      await handleSave();
      const result = await preview.mutateAsync({
        id: template.id,
        payload: { scenario },
      });
      setPreviewValues(result.boundValues);
      setWorkspaceTab(openPdf ? 'preview' : 'preview');
      if (openPdf) {
        await globalPayrollApi.previewPayslipTemplatePdf(template.id, { scenario });
      } else {
        toast.success('Synthetic preview loaded');
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  function displayValue(bindingKey: string, showTokens: boolean) {
    if (!showTokens && previewValues[bindingKey]) return previewValues[bindingKey];
    return bindingToken(bindingKey);
  }

  const targetSectionId =
    selection?.kind === 'field' || selection?.kind === 'section'
      ? selection.sectionId
      : layout.sections[0]?.id;

  function renderCanvas(showTokens: boolean) {
    const visibleSections = layout.sections
      .filter((s) => s.visible)
      .sort((a, b) => a.order - b.order);

    const earnings = visibleSections.find((s) => s.type === 'Earnings');
    const deductions = visibleSections.find((s) => s.type === 'Deductions');
    const header = visibleSections.find((s) => s.type === 'CompanyHeader');
    const employee = visibleSections.find((s) => s.type === 'Employee');
    const payroll = visibleSections.find((s) => s.type === 'Payroll');
    const attendance = visibleSections.find((s) => s.type === 'Attendance');
    const summary = visibleSections.find((s) => s.type === 'Summary');
    const footer = visibleSections.find((s) => s.type === 'Footer');
    const others = visibleSections.filter(
      (s) =>
        ![
          header?.id,
          employee?.id,
          payroll?.id,
          earnings?.id,
          deductions?.id,
          attendance?.id,
          summary?.id,
          footer?.id,
        ].includes(s.id),
    );

    return (
      <div
        className={cn(
          'mx-auto bg-white text-slate-900 shadow-md',
          showGrid && 'bg-[linear-gradient(to_right,#f1f5f9_1px,transparent_1px),linear-gradient(to_bottom,#f1f5f9_1px,transparent_1px)] bg-[size:24px_24px]',
        )}
        style={{
          width: 720,
          minHeight: 1018,
          transform: `scale(${zoom / 100})`,
          transformOrigin: 'top center',
        }}
      >
        <div className="space-y-3 p-6">
          {header ? (
            <CanvasSection
              section={header}
              selected={selection?.sectionId === header.id}
              readOnly={readOnly}
              onSelect={() => setSelection({ kind: 'section', sectionId: header.id })}
              onDuplicate={() => duplicateSection(header.id)}
              onRemove={() => removeSection(header.id)}
              onMoveUp={() =>
                reorderSections(
                  layout.sections.findIndex((s) => s.id === header.id),
                  layout.sections.findIndex((s) => s.id === header.id) - 1,
                )
              }
              onMoveDown={() =>
                reorderSections(
                  layout.sections.findIndex((s) => s.id === header.id),
                  layout.sections.findIndex((s) => s.id === header.id) + 1,
                )
              }
            >
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded bg-slate-900 text-[10px] font-bold tracking-wide text-amber-300">
                    AETRAM
                  </div>
                  <div>
                    <p className="text-sm font-semibold">
                      {displayValue('Company.Name', showTokens)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {displayValue('LegalEntity.Name', showTokens)}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {displayValue('LegalEntity.Address', showTokens)}
                    </p>
                  </div>
                </div>
                <div className="text-right text-[11px] text-muted-foreground">
                  <p>A4 · {layout.orientation}</p>
                  <p>{meta.currencyCode || '—'}</p>
                </div>
              </div>
            </CanvasSection>
          ) : null}

          {(employee || payroll) && (
            <div className="grid gap-3 sm:grid-cols-2">
              {employee ? (
                <CanvasSection
                  section={employee}
                  selected={selection?.sectionId === employee.id}
                  readOnly={readOnly}
                  compact
                  onSelect={() => setSelection({ kind: 'section', sectionId: employee.id })}
                  onDuplicate={() => duplicateSection(employee.id)}
                  onRemove={() => removeSection(employee.id)}
                  onMoveUp={() =>
                    reorderSections(
                      layout.sections.findIndex((s) => s.id === employee.id),
                      layout.sections.findIndex((s) => s.id === employee.id) - 1,
                    )
                  }
                  onMoveDown={() =>
                    reorderSections(
                      layout.sections.findIndex((s) => s.id === employee.id),
                      layout.sections.findIndex((s) => s.id === employee.id) + 1,
                    )
                  }
                >
                  <FieldGrid
                    section={employee}
                    showTokens={showTokens}
                    previewValues={previewValues}
                    selection={selection}
                    onSelectField={(fieldId) =>
                      setSelection({ kind: 'field', sectionId: employee.id, fieldId })
                    }
                  />
                </CanvasSection>
              ) : null}
              {payroll ? (
                <CanvasSection
                  section={payroll}
                  selected={selection?.sectionId === payroll.id}
                  readOnly={readOnly}
                  compact
                  onSelect={() => setSelection({ kind: 'section', sectionId: payroll.id })}
                  onDuplicate={() => duplicateSection(payroll.id)}
                  onRemove={() => removeSection(payroll.id)}
                  onMoveUp={() =>
                    reorderSections(
                      layout.sections.findIndex((s) => s.id === payroll.id),
                      layout.sections.findIndex((s) => s.id === payroll.id) - 1,
                    )
                  }
                  onMoveDown={() =>
                    reorderSections(
                      layout.sections.findIndex((s) => s.id === payroll.id),
                      layout.sections.findIndex((s) => s.id === payroll.id) + 1,
                    )
                  }
                >
                  <FieldGrid
                    section={payroll}
                    showTokens={showTokens}
                    previewValues={previewValues}
                    selection={selection}
                    onSelectField={(fieldId) =>
                      setSelection({ kind: 'field', sectionId: payroll.id, fieldId })
                    }
                  />
                </CanvasSection>
              ) : null}
            </div>
          )}

          {(earnings || deductions) && (
            <div className="grid gap-3 sm:grid-cols-2">
              {earnings ? (
                <TableSection
                  section={earnings}
                  selected={selection?.sectionId === earnings.id}
                  readOnly={readOnly}
                  showTokens={showTokens}
                  previewValues={previewValues}
                  selection={selection}
                  onSelect={() => setSelection({ kind: 'section', sectionId: earnings.id })}
                  onSelectField={(fieldId) =>
                    setSelection({ kind: 'field', sectionId: earnings.id, fieldId })
                  }
                  onDuplicate={() => duplicateSection(earnings.id)}
                  onRemove={() => removeSection(earnings.id)}
                  onMoveUp={() =>
                    reorderSections(
                      layout.sections.findIndex((s) => s.id === earnings.id),
                      layout.sections.findIndex((s) => s.id === earnings.id) - 1,
                    )
                  }
                  onMoveDown={() =>
                    reorderSections(
                      layout.sections.findIndex((s) => s.id === earnings.id),
                      layout.sections.findIndex((s) => s.id === earnings.id) + 1,
                    )
                  }
                />
              ) : null}
              {deductions ? (
                <TableSection
                  section={deductions}
                  selected={selection?.sectionId === deductions.id}
                  readOnly={readOnly}
                  showTokens={showTokens}
                  previewValues={previewValues}
                  selection={selection}
                  onSelect={() => setSelection({ kind: 'section', sectionId: deductions.id })}
                  onSelectField={(fieldId) =>
                    setSelection({ kind: 'field', sectionId: deductions.id, fieldId })
                  }
                  onDuplicate={() => duplicateSection(deductions.id)}
                  onRemove={() => removeSection(deductions.id)}
                  onMoveUp={() =>
                    reorderSections(
                      layout.sections.findIndex((s) => s.id === deductions.id),
                      layout.sections.findIndex((s) => s.id === deductions.id) - 1,
                    )
                  }
                  onMoveDown={() =>
                    reorderSections(
                      layout.sections.findIndex((s) => s.id === deductions.id),
                      layout.sections.findIndex((s) => s.id === deductions.id) + 1,
                    )
                  }
                />
              ) : null}
            </div>
          )}

          {summary ? (
            <CanvasSection
              section={summary}
              selected={selection?.sectionId === summary.id}
              readOnly={readOnly}
              onSelect={() => setSelection({ kind: 'section', sectionId: summary.id })}
              onDuplicate={() => duplicateSection(summary.id)}
              onRemove={() => removeSection(summary.id)}
              onMoveUp={() =>
                reorderSections(
                  layout.sections.findIndex((s) => s.id === summary.id),
                  layout.sections.findIndex((s) => s.id === summary.id) - 1,
                )
              }
              onMoveDown={() =>
                reorderSections(
                  layout.sections.findIndex((s) => s.id === summary.id),
                  layout.sections.findIndex((s) => s.id === summary.id) + 1,
                )
              }
            >
              <div className="grid gap-2 sm:grid-cols-3">
                {summary.fields
                  .filter((f) => f.visible)
                  .sort((a, b) => a.order - b.order)
                  .slice(0, 3)
                  .map((field) => (
                    <button
                      key={field.id}
                      type="button"
                      className={cn(
                        'rounded-md border px-3 py-2 text-left',
                        field.bindingKey.includes('NetPay')
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-muted/40',
                        selection?.kind === 'field' &&
                          selection.fieldId === field.id &&
                          'ring-2 ring-primary/50',
                      )}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelection({
                          kind: 'field',
                          sectionId: summary.id,
                          fieldId: field.id,
                        });
                      }}
                    >
                      <p
                        className={cn(
                          'text-[10px] uppercase tracking-wide',
                          field.bindingKey.includes('NetPay') ? 'text-primary-foreground/90' : 'text-muted-foreground',
                        )}
                      >
                        {field.label}
                      </p>
                      <p className="mt-0.5 text-sm font-semibold">
                        {displayValue(field.bindingKey, showTokens)}
                      </p>
                    </button>
                  ))}
              </div>
            </CanvasSection>
          ) : null}

          {attendance ? (
            <CanvasSection
              section={attendance}
              selected={selection?.sectionId === attendance.id}
              readOnly={readOnly}
              onSelect={() => setSelection({ kind: 'section', sectionId: attendance.id })}
              onDuplicate={() => duplicateSection(attendance.id)}
              onRemove={() => removeSection(attendance.id)}
              onMoveUp={() =>
                reorderSections(
                  layout.sections.findIndex((s) => s.id === attendance.id),
                  layout.sections.findIndex((s) => s.id === attendance.id) - 1,
                )
              }
              onMoveDown={() =>
                reorderSections(
                  layout.sections.findIndex((s) => s.id === attendance.id),
                  layout.sections.findIndex((s) => s.id === attendance.id) + 1,
                )
              }
            >
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {attendance.fields
                  .filter((f) => f.visible)
                  .sort((a, b) => a.order - b.order)
                  .map((field) => (
                    <button
                      key={field.id}
                      type="button"
                      className={cn(
                        'rounded border border-border bg-muted/40 px-2 py-1.5 text-center',
                        selection?.kind === 'field' &&
                          selection.fieldId === field.id &&
                          'ring-2 ring-primary/50',
                      )}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelection({
                          kind: 'field',
                          sectionId: attendance.id,
                          fieldId: field.id,
                        });
                      }}
                    >
                      <p className="text-[10px] text-muted-foreground">{field.label}</p>
                      <p className="text-xs font-semibold">
                        {displayValue(field.bindingKey, showTokens)}
                      </p>
                    </button>
                  ))}
              </div>
            </CanvasSection>
          ) : null}

          {others.map((section) => (
            <CanvasSection
              key={section.id}
              section={section}
              selected={selection?.sectionId === section.id}
              readOnly={readOnly}
              onSelect={() => setSelection({ kind: 'section', sectionId: section.id })}
              onDuplicate={() => duplicateSection(section.id)}
              onRemove={() => removeSection(section.id)}
              onMoveUp={() =>
                reorderSections(
                  layout.sections.findIndex((s) => s.id === section.id),
                  layout.sections.findIndex((s) => s.id === section.id) - 1,
                )
              }
              onMoveDown={() =>
                reorderSections(
                  layout.sections.findIndex((s) => s.id === section.id),
                  layout.sections.findIndex((s) => s.id === section.id) + 1,
                )
              }
            >
              <FieldGrid
                section={section}
                showTokens={showTokens}
                previewValues={previewValues}
                selection={selection}
                onSelectField={(fieldId) =>
                  setSelection({ kind: 'field', sectionId: section.id, fieldId })
                }
              />
            </CanvasSection>
          ))}

          {footer ? (
            <CanvasSection
              section={footer}
              selected={selection?.sectionId === footer.id}
              readOnly={readOnly}
              onSelect={() => setSelection({ kind: 'section', sectionId: footer.id })}
              onDuplicate={() => duplicateSection(footer.id)}
              onRemove={() => removeSection(footer.id)}
              onMoveUp={() =>
                reorderSections(
                  layout.sections.findIndex((s) => s.id === footer.id),
                  layout.sections.findIndex((s) => s.id === footer.id) - 1,
                )
              }
              onMoveDown={() =>
                reorderSections(
                  layout.sections.findIndex((s) => s.id === footer.id),
                  layout.sections.findIndex((s) => s.id === footer.id) + 1,
                )
              }
            >
              <p className="text-[11px] text-muted-foreground">
                {displayValue('Company.FooterNote', showTokens)}
              </p>
              <p className="mt-1 text-[10px] text-slate-400">
                System-generated payslip · Template {template.currentVersionLabel}
              </p>
            </CanvasSection>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="-mx-1 space-y-0 overflow-hidden rounded-lg border bg-background">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          {onBack ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 gap-1.5"
              onClick={onBack}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Run Payroll
            </Button>
          ) : null}
          <LayoutTemplate className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold">Payslip Template Designer</h2>
          <Badge variant="secondary" className="font-normal">
            {template.status} {template.currentVersionLabel}
          </Badge>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button type="button" variant="outline" size="sm" onClick={() => void handleValidate()}>
            <ShieldCheck className="mr-1 h-3.5 w-3.5" />
            Validate
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => void handlePreview(true)}>
            <FileText className="mr-1 h-3.5 w-3.5" />
            Preview (PDF)
          </Button>
          <Button type="button" size="sm" onClick={() => void handlePublish()} disabled={readOnly}>
            <Upload className="mr-1 h-3.5 w-3.5" />
            Publish
          </Button>
          {readOnly ? (
            <Button type="button" variant="secondary" size="sm" onClick={() => void handleNewVersion()}>
              New Draft Version
            </Button>
          ) : (
            <Button type="button" variant="secondary" size="sm" onClick={() => void handleSave()}>
              <Save className="mr-1 h-3.5 w-3.5" />
              Save Draft
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="ghost" size="icon" className="h-8 w-8">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {onBack ? (
                <DropdownMenuItem onClick={onBack}>Back to Run Payroll</DropdownMenuItem>
              ) : null}
              <DropdownMenuItem onClick={() => void handlePreview(false)}>
                Load synthetic preview
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onCloseLibrary}>Template Library</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Context bar */}
      <div className="grid gap-2 border-b bg-muted/30 px-3 py-2 md:grid-cols-6">
        <div>
          <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
            Configuration Profile
          </Label>
          <Input
            className="h-8 bg-background"
            value={template.configurationProfileLabel || '—'}
            disabled
          />
        </div>
        <div>
          <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
            Template Name
          </Label>
          <Input
            className="h-8 bg-background"
            value={meta.name}
            disabled={readOnly}
            onChange={(e) => setMeta((m) => ({ ...m, name: e.target.value }))}
          />
        </div>
        <div>
          <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">Version</Label>
          <Input
            className="h-8 bg-background"
            value={`${template.currentVersionLabel} (${template.status})`}
            disabled
          />
        </div>
        <div>
          <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">Country</Label>
          <Input
            className="h-8 bg-background"
            value={`${countryFlagEmoji(meta.countryCode)} ${meta.countryCode}`}
            disabled
          />
        </div>
        <div>
          <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
            Legal Entity
          </Label>
          <Input
            className="h-8 bg-background"
            value={template.legalEntityName || '—'}
            disabled
          />
        </div>
        <div className="flex items-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 w-full"
            onClick={onCloseLibrary}
          >
            Template Library
          </Button>
        </div>
      </div>

      <Tabs value={workspaceTab} onValueChange={setWorkspaceTab} className="gap-0">
        <div className="border-b px-3">
          <TabsList className="h-9 bg-transparent p-0">
            <TabsTrigger value="design" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:shadow-none">
              Design
            </TabsTrigger>
            <TabsTrigger value="preview" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:shadow-none">
              Preview
            </TabsTrigger>
            <TabsTrigger value="versions" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:shadow-none">
              Versions
            </TabsTrigger>
            <TabsTrigger value="details" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:shadow-none">
              Details
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="design" className="mt-0">
          <div className="grid min-h-[720px] lg:grid-cols-[260px_minmax(0,1fr)_300px]">
            {/* Left palette */}
            <div className="border-r bg-card">
              <div className="border-b px-3 py-2">
                <p className="text-xs font-semibold">Elements and Data Fields</p>
                <div className="relative mt-2">
                  <Search className="pointer-events-none absolute top-1/2 left-2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    className="h-8 pl-7"
                    placeholder="Search fields…"
                    value={paletteSearch}
                    onChange={(e) => setPaletteSearch(e.target.value)}
                  />
                </div>
              </div>
              <ScrollArea className="h-[660px]">
                <div className="space-y-3 p-3">
                  <div>
                    <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Layout Components
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {LAYOUT_COMPONENTS.map((item) => (
                        <button
                          key={item.key}
                          type="button"
                          disabled={readOnly}
                          className="flex flex-col items-start gap-1 rounded-md border bg-background px-2 py-2 text-left text-[11px] hover:border-primary/50 hover:bg-primary/10 disabled:opacity-50"
                          onClick={() => addSectionFromComponent(item.key)}
                        >
                          <item.icon className="h-3.5 w-3.5 text-primary" />
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <Separator />
                  <div>
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Data Fields
                    </p>
                    {!targetSectionId ? (
                      <p className="text-xs text-muted-foreground">Select a section first.</p>
                    ) : (
                      <Accordion type="multiple" defaultValue={bindingsByGroup.slice(0, 3).map(([g]) => g)} className="w-full">
                        {bindingsByGroup.map(([group, items]) => (
                          <AccordionItem key={group} value={group}>
                            <AccordionTrigger className="py-2 text-xs">
                              {GROUP_LABELS[group] ?? group}
                            </AccordionTrigger>
                            <AccordionContent className="space-y-0.5 pb-2">
                              {items.map((binding) => (
                                <button
                                  key={binding.key}
                                  type="button"
                                  disabled={readOnly || !binding.allowedOnPayslip}
                                  className={cn(
                                    'flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-[11px] hover:bg-muted',
                                    !binding.allowedOnPayslip && 'opacity-50',
                                  )}
                                  title={binding.key}
                                  onClick={() => addField(targetSectionId, binding)}
                                >
                                  <span className="truncate">{binding.label}</span>
                                  {binding.sensitive ? (
                                    <Badge variant="outline" className="h-4 text-[9px]">
                                      Sensitive
                                    </Badge>
                                  ) : null}
                                </button>
                              ))}
                            </AccordionContent>
                          </AccordionItem>
                        ))}
                      </Accordion>
                    )}
                  </div>
                </div>
              </ScrollArea>
            </div>

            {/* Canvas */}
            <div className="flex min-w-0 flex-col bg-slate-100/80">
              <div className="flex flex-wrap items-center gap-1 border-b bg-card px-2 py-1.5">
                <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={undo} disabled={!history.length}>
                  <Undo2 className="h-3.5 w-3.5" />
                </Button>
                <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={redo} disabled={!future.length}>
                  <Redo2 className="h-3.5 w-3.5" />
                </Button>
                <Separator orientation="vertical" className="mx-1 h-5" />
                <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => setZoom((z) => Math.max(60, z - 10))}>
                  <ZoomOut className="h-3.5 w-3.5" />
                </Button>
                <span className="w-10 text-center text-[11px] text-muted-foreground">{zoom}%</span>
                <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => setZoom((z) => Math.min(140, z + 10))}>
                  <ZoomIn className="h-3.5 w-3.5" />
                </Button>
                <Separator orientation="vertical" className="mx-1 h-5" />
                <Button
                  type="button"
                  variant={showGrid ? 'secondary' : 'ghost'}
                  size="sm"
                  className="h-7"
                  onClick={() => setShowGrid((v) => !v)}
                >
                  <Grid3X3 className="mr-1 h-3.5 w-3.5" />
                  Grid
                </Button>
                <div className="ml-auto flex items-center gap-2">
                  <Select value={scenario} onValueChange={setScenario}>
                    <SelectTrigger className="h-7 w-[140px] text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Regular">Regular</SelectItem>
                      <SelectItem value="PartialPeriod">Partial period</SelectItem>
                      <SelectItem value="WithDeductions">With deductions</SelectItem>
                      <SelectItem value="WithOvertime">With overtime</SelectItem>
                      <SelectItem value="WithLeave">With leave</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <ScrollArea className="h-[680px]">
                <div className="flex justify-center overflow-auto py-6">{renderCanvas(true)}</div>
              </ScrollArea>
            </div>

            {/* Right properties */}
            <div className="border-l bg-card">
              <Tabs value={rightTab} onValueChange={setRightTab}>
                <div className="border-b px-2 pt-2">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="properties">Properties</TabsTrigger>
                    <TabsTrigger value="structure">Template Structure</TabsTrigger>
                  </TabsList>
                </div>
                <TabsContent value="properties" className="mt-0 p-3">
                  {!selection ? (
                    <p className="text-sm text-muted-foreground">
                      Select a section or field on the canvas.
                    </p>
                  ) : selectedField ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold">Field</p>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive"
                          disabled={readOnly}
                          onClick={() => removeField(selection.sectionId, selectedField.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                      <PropField label="Display label">
                        <Input
                          className="h-8"
                          value={selectedField.label}
                          disabled={readOnly}
                          onChange={(e) =>
                            updateField(selection.sectionId, selectedField.id, {
                              label: e.target.value,
                            })
                          }
                        />
                      </PropField>
                      <PropField label="Data binding">
                        <Input className="h-8 font-mono text-[11px]" value={selectedField.bindingKey} disabled />
                      </PropField>
                      <div className="flex items-center justify-between">
                        <Label className="text-xs">Visible</Label>
                        <Switch
                          checked={selectedField.visible}
                          disabled={readOnly}
                          onCheckedChange={(v) =>
                            updateField(selection.sectionId, selectedField.id, { visible: v })
                          }
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label className="text-xs">Required</Label>
                        <Switch
                          checked={selectedField.required}
                          disabled={readOnly}
                          onCheckedChange={(v) =>
                            updateField(selection.sectionId, selectedField.id, { required: v })
                          }
                        />
                      </div>
                      <PropField label="Format">
                        <Select
                          value={selectedField.format.type}
                          disabled={readOnly}
                          onValueChange={(v) =>
                            updateField(selection.sectionId, selectedField.id, {
                              format: { ...selectedField.format, type: v },
                            })
                          }
                        >
                          <SelectTrigger className="h-8">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {['Text', 'Number', 'Currency', 'Date', 'Percent'].map((t) => (
                              <SelectItem key={t} value={t}>
                                {t}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </PropField>
                      <PropField label="Font size">
                        <Input
                          className="h-8"
                          type="number"
                          value={selectedField.style.fontSize ?? ''}
                          disabled={readOnly}
                          onChange={(e) =>
                            updateField(selection.sectionId, selectedField.id, {
                              style: {
                                ...selectedField.style,
                                fontSize: e.target.value ? Number(e.target.value) : null,
                              },
                            })
                          }
                        />
                      </PropField>
                      <PropField label="Text align">
                        <Select
                          value={selectedField.style.textAlign ?? 'left'}
                          disabled={readOnly}
                          onValueChange={(v) =>
                            updateField(selection.sectionId, selectedField.id, {
                              style: { ...selectedField.style, textAlign: v },
                            })
                          }
                        >
                          <SelectTrigger className="h-8">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="left">Left</SelectItem>
                            <SelectItem value="center">Center</SelectItem>
                            <SelectItem value="right">Right</SelectItem>
                          </SelectContent>
                        </Select>
                      </PropField>
                    </div>
                  ) : selectedSection ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold">Section</p>
                        <div className="flex gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            disabled={readOnly}
                            onClick={() => duplicateSection(selectedSection.id)}
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-destructive"
                            disabled={readOnly}
                            onClick={() => removeSection(selectedSection.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                      <PropField label="Section title">
                        <Input
                          className="h-8"
                          value={selectedSection.title}
                          disabled={readOnly}
                          onChange={(e) =>
                            updateSection(selectedSection.id, { title: e.target.value })
                          }
                        />
                      </PropField>
                      <PropField label="Data source">
                        <Select
                          value={selectedSection.dataSource}
                          disabled={readOnly}
                          onValueChange={(v) =>
                            updateSection(selectedSection.id, { dataSource: v })
                          }
                        >
                          <SelectTrigger className="h-8">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="None">None</SelectItem>
                            <SelectItem value="Earnings">Earnings (Payroll Results)</SelectItem>
                            <SelectItem value="Deductions">Deductions (Payroll Results)</SelectItem>
                            <SelectItem value="EmployerContributions">
                              Employer Contributions
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </PropField>
                      <div>
                        <Label className="text-xs">Display type</Label>
                        <div className="mt-1 grid grid-cols-2 gap-1">
                          {['Table', 'List'].map((t) => (
                            <Button
                              key={t}
                              type="button"
                              size="sm"
                              variant={selectedSection.displayType === t ? 'default' : 'outline'}
                              className="h-8"
                              disabled={readOnly}
                              onClick={() =>
                                updateSection(selectedSection.id, { displayType: t })
                              }
                            >
                              {t}
                            </Button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <Label className="mb-1 block text-xs">Columns</Label>
                        <div className="flex flex-wrap gap-1">
                          {(selectedSection.columns ?? []).map((col) => (
                            <Badge key={col} variant="secondary" className="capitalize">
                              {col === 'name' ? 'Component Name' : col}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <Label className="text-xs">Show total row</Label>
                        <Switch
                          checked={selectedSection.showTotal}
                          disabled={readOnly}
                          onCheckedChange={(v) =>
                            updateSection(selectedSection.id, { showTotal: v })
                          }
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label className="text-xs">Show currency</Label>
                        <Switch
                          checked={selectedSection.showCurrency}
                          disabled={readOnly}
                          onCheckedChange={(v) =>
                            updateSection(selectedSection.id, { showCurrency: v })
                          }
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label className="text-xs">Visible</Label>
                        <Switch
                          checked={selectedSection.visible}
                          disabled={readOnly}
                          onCheckedChange={(v) =>
                            updateSection(selectedSection.id, { visible: v })
                          }
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label className="text-xs">Page break before</Label>
                        <Switch
                          checked={Boolean(selectedSection.pageBreakBefore)}
                          disabled={readOnly}
                          onCheckedChange={(v) =>
                            updateSection(selectedSection.id, { pageBreakBefore: v })
                          }
                        />
                      </div>
                      <PropField label="Total row label">
                        <Input
                          className="h-8"
                          value={selectedSection.totalLabel ?? ''}
                          disabled={readOnly}
                          onChange={(e) =>
                            updateSection(selectedSection.id, { totalLabel: e.target.value })
                          }
                        />
                      </PropField>
                      <PropField label="Background color">
                        <div className="flex gap-2">
                          <Input
                            className="h-8"
                            value={selectedSection.style.backgroundColor ?? ''}
                            disabled={readOnly}
                            onChange={(e) =>
                              updateSection(selectedSection.id, {
                                style: {
                                  ...selectedSection.style,
                                  backgroundColor: e.target.value,
                                },
                              })
                            }
                          />
                          <input
                            type="color"
                            className="h-8 w-10 cursor-pointer rounded border"
                            disabled={readOnly}
                            value={selectedSection.style.backgroundColor || '#E8F1FF'}
                            onChange={(e) =>
                              updateSection(selectedSection.id, {
                                style: {
                                  ...selectedSection.style,
                                  backgroundColor: e.target.value,
                                },
                              })
                            }
                          />
                        </div>
                      </PropField>
                      <Accordion type="multiple" className="w-full">
                        <AccordionItem value="spacing">
                          <AccordionTrigger className="py-2 text-xs">
                            Spacing & Layout
                          </AccordionTrigger>
                          <AccordionContent className="space-y-2">
                            <PropField label="Padding">
                              <Input
                                className="h-8"
                                type="number"
                                value={selectedSection.style.padding ?? ''}
                                disabled={readOnly}
                                onChange={(e) =>
                                  updateSection(selectedSection.id, {
                                    style: {
                                      ...selectedSection.style,
                                      padding: e.target.value ? Number(e.target.value) : null,
                                    },
                                  })
                                }
                              />
                            </PropField>
                            <PropField label="Margin">
                              <Input
                                className="h-8"
                                type="number"
                                value={selectedSection.style.margin ?? ''}
                                disabled={readOnly}
                                onChange={(e) =>
                                  updateSection(selectedSection.id, {
                                    style: {
                                      ...selectedSection.style,
                                      margin: e.target.value ? Number(e.target.value) : null,
                                    },
                                  })
                                }
                              />
                            </PropField>
                          </AccordionContent>
                        </AccordionItem>
                        <AccordionItem value="border">
                          <AccordionTrigger className="py-2 text-xs">
                            Border & Appearance
                          </AccordionTrigger>
                          <AccordionContent>
                            <PropField label="Border">
                              <Input
                                className="h-8"
                                placeholder="1px solid #cbd5e1"
                                value={selectedSection.style.border ?? ''}
                                disabled={readOnly}
                                onChange={(e) =>
                                  updateSection(selectedSection.id, {
                                    style: {
                                      ...selectedSection.style,
                                      border: e.target.value,
                                    },
                                  })
                                }
                              />
                            </PropField>
                          </AccordionContent>
                        </AccordionItem>
                      </Accordion>
                      {selectedSection.dataSource !== 'None' ? (
                        <div className="rounded-md border border-primary/30 bg-primary/10 px-3 py-2 text-[11px] text-foreground">
                          <p className="font-semibold">Data Binding</p>
                          <p className="mt-0.5">
                            This section is bound to finalized payroll results (
                            {selectedSection.dataSource}) and will not perform any calculation.
                          </p>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </TabsContent>
                <TabsContent value="structure" className="mt-0 p-3">
                  <div className="space-y-1">
                    {layout.sections
                      .slice()
                      .sort((a, b) => a.order - b.order)
                      .map((section, index) => (
                        <div key={section.id} className="rounded border">
                          <button
                            type="button"
                            className={cn(
                              'flex w-full items-center justify-between px-2 py-1.5 text-left text-xs hover:bg-muted',
                              selection?.sectionId === section.id && 'bg-primary/10',
                            )}
                            onClick={() =>
                              setSelection({ kind: 'section', sectionId: section.id })
                            }
                          >
                            <span className="truncate font-medium">
                              {index + 1}. {section.title}
                            </span>
                            <span className="flex items-center gap-0.5">
                              <ArrowUp
                                className="h-3 w-3 text-muted-foreground"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  reorderSections(index, index - 1);
                                }}
                              />
                              <ArrowDown
                                className="h-3 w-3 text-muted-foreground"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  reorderSections(index, index + 1);
                                }}
                              />
                            </span>
                          </button>
                          <div className="border-t bg-muted/20 px-2 py-1">
                            {section.fields
                              .slice()
                              .sort((a, b) => a.order - b.order)
                              .map((field, fieldIndex) => (
                                <button
                                  key={field.id}
                                  type="button"
                                  className={cn(
                                    'flex w-full items-center justify-between rounded px-1 py-1 text-left text-[11px] text-muted-foreground hover:bg-background',
                                    selection?.kind === 'field' &&
                                      selection.fieldId === field.id &&
                                      'bg-primary/15 text-foreground',
                                  )}
                                  onClick={() =>
                                    setSelection({
                                      kind: 'field',
                                      sectionId: section.id,
                                      fieldId: field.id,
                                    })
                                  }
                                >
                                  <span className="truncate">{field.label}</span>
                                  <span className="flex gap-0.5">
                                    <ArrowUp
                                      className="h-3 w-3"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        reorderFields(section.id, fieldIndex, fieldIndex - 1);
                                      }}
                                    />
                                    <ArrowDown
                                      className="h-3 w-3"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        reorderFields(section.id, fieldIndex, fieldIndex + 1);
                                      }}
                                    />
                                  </span>
                                </button>
                              ))}
                          </div>
                        </div>
                      ))}
                  </div>
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="preview" className="mt-0 bg-slate-100/80 p-4">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Badge variant="outline">Synthetic data</Badge>
            <Select value={scenario} onValueChange={setScenario}>
              <SelectTrigger className="h-8 w-[160px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Regular">Regular</SelectItem>
                <SelectItem value="PartialPeriod">Partial period</SelectItem>
                <SelectItem value="WithDeductions">With deductions</SelectItem>
                <SelectItem value="WithOvertime">With overtime</SelectItem>
                <SelectItem value="WithLeave">With leave</SelectItem>
              </SelectContent>
            </Select>
            <Button type="button" size="sm" variant="outline" onClick={() => void handlePreview(false)}>
              Refresh preview
            </Button>
            <Button type="button" size="sm" onClick={() => void handlePreview(true)}>
              Open PDF
            </Button>
          </div>
          <div className="flex justify-center overflow-auto py-2">{renderCanvas(false)}</div>
        </TabsContent>

        <TabsContent value="versions" className="mt-0 p-4">
          <div className="overflow-hidden rounded-md border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-3 py-2">Version</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Effective</th>
                  <th className="px-3 py-2">Created</th>
                  <th className="px-3 py-2">Published</th>
                </tr>
              </thead>
              <tbody>
                {template.versions.map((v) => (
                  <tr key={v.id} className="border-t">
                    <td className="px-3 py-2 font-medium">{v.versionLabel}</td>
                    <td className="px-3 py-2">
                      <StatusBadge label={v.status} tone={templateStatusTone(v.status)} />
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {formatShortDate(v.effectiveFrom)}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {formatShortDate(v.createdDate)}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {formatShortDate(v.publishedDate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="details" className="mt-0 p-4">
          <div className="grid max-w-2xl gap-3 sm:grid-cols-2">
            <PropField label="Template code">
              <Input
                className="h-8"
                value={meta.code}
                disabled={readOnly}
                onChange={(e) => setMeta((m) => ({ ...m, code: e.target.value }))}
              />
            </PropField>
            <PropField label="Currency">
              <Input
                className="h-8"
                value={meta.currencyCode}
                disabled={readOnly}
                onChange={(e) => setMeta((m) => ({ ...m, currencyCode: e.target.value }))}
              />
            </PropField>
            <PropField label="Organization">
              <Input className="h-8" value={template.organizationName || '—'} disabled />
            </PropField>
            <PropField label="Legal entity">
              <Input className="h-8" value={template.legalEntityName || '—'} disabled />
            </PropField>
            <PropField label="Page size">
              <Input className="h-8" value={layout.pageSize} disabled />
            </PropField>
            <PropField label="Orientation">
              <Select
                value={layout.orientation}
                disabled={readOnly}
                onValueChange={(v) => commitLayout({ ...layout, orientation: v })}
              >
                <SelectTrigger className="h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Portrait">Portrait</SelectItem>
                  <SelectItem value="Landscape">Landscape</SelectItem>
                </SelectContent>
              </Select>
            </PropField>
          </div>
          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Recent activity
            </p>
            <div className="space-y-1 rounded-md border p-2">
              {template.activities.length === 0 ? (
                <p className="text-sm text-muted-foreground">No activity yet.</p>
              ) : (
                template.activities.slice(0, 12).map((a) => (
                  <div key={a.id} className="flex justify-between gap-2 text-xs">
                    <span>
                      <strong>{a.action}</strong> — {a.summary}
                    </span>
                    <span className="shrink-0 text-muted-foreground">
                      {formatShortDate(a.createdDate)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function PropField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <Label className="text-xs">{label}</Label>
      <div className="mt-1">{children}</div>
    </div>
  );
}

function CanvasSection({
  section,
  selected,
  readOnly,
  compact,
  children,
  onSelect,
  onDuplicate,
  onRemove,
  onMoveUp,
  onMoveDown,
}: {
  section: GlobalPayrollPayslipSection;
  selected: boolean;
  readOnly: boolean;
  compact?: boolean;
  children: React.ReactNode;
  onSelect: () => void;
  onDuplicate: () => void;
  onRemove: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}) {
  return (
    <div
      className={cn(
        'relative rounded-md border border-transparent p-2 transition',
        selected && 'border-primary bg-primary/10/40 shadow-[0_0_0_1px_color-mix(in_oklab,var(--primary)_35%,transparent)]',
      )}
      style={{
        backgroundColor: section.style.backgroundColor || undefined,
      }}
      onClick={onSelect}
    >
      {selected && !readOnly ? (
        <div className="absolute -top-3 right-2 z-10 flex items-center gap-0.5 rounded-md border bg-white px-1 py-0.5 shadow-sm">
          <button type="button" className="rounded p-0.5 hover:bg-slate-100" onClick={(e) => { e.stopPropagation(); onMoveUp(); }}>
            <ArrowUp className="h-3 w-3" />
          </button>
          <button type="button" className="rounded p-0.5 hover:bg-slate-100" onClick={(e) => { e.stopPropagation(); onMoveDown(); }}>
            <ArrowDown className="h-3 w-3" />
          </button>
          <button type="button" className="rounded p-0.5 hover:bg-slate-100" onClick={(e) => { e.stopPropagation(); onDuplicate(); }}>
            <Copy className="h-3 w-3" />
          </button>
          <button type="button" className="rounded p-0.5 text-red-600 hover:bg-red-50" onClick={(e) => { e.stopPropagation(); onRemove(); }}>
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      ) : null}
      {!compact ? (
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          {section.title}
        </p>
      ) : (
        <p className="mb-1 text-[11px] font-semibold text-slate-600">{section.title}</p>
      )}
      {children}
    </div>
  );
}

function FieldGrid({
  section,
  showTokens,
  previewValues,
  selection,
  onSelectField,
}: {
  section: GlobalPayrollPayslipSection;
  showTokens: boolean;
  previewValues: Record<string, string>;
  selection: Selection;
  onSelectField: (fieldId: string) => void;
}) {
  return (
    <div className="space-y-1">
      {section.fields
        .filter((f) => f.visible)
        .sort((a, b) => a.order - b.order)
        .map((field) => (
          <button
            key={field.id}
            type="button"
            className={cn(
              'flex w-full items-center justify-between rounded px-1 py-0.5 text-left text-xs hover:bg-white/80',
              selection?.kind === 'field' &&
                selection.fieldId === field.id &&
                'bg-primary/15 ring-1 ring-primary/40',
            )}
            onClick={(e) => {
              e.stopPropagation();
              onSelectField(field.id);
            }}
          >
            <span className="text-muted-foreground">{field.label}</span>
            <span className="font-medium text-slate-800">
              {showTokens
                ? bindingToken(field.bindingKey)
                : previewValues[field.bindingKey] ?? bindingToken(field.bindingKey)}
            </span>
          </button>
        ))}
    </div>
  );
}

function TableSection({
  section,
  selected,
  readOnly,
  showTokens,
  previewValues,
  selection,
  onSelect,
  onSelectField,
  onDuplicate,
  onRemove,
  onMoveUp,
  onMoveDown,
}: {
  section: GlobalPayrollPayslipSection;
  selected: boolean;
  readOnly: boolean;
  showTokens: boolean;
  previewValues: Record<string, string>;
  selection: Selection;
  onSelect: () => void;
  onSelectField: (fieldId: string) => void;
  onDuplicate: () => void;
  onRemove: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}) {
  return (
    <CanvasSection
      section={section}
      selected={selected}
      readOnly={readOnly}
      onSelect={onSelect}
      onDuplicate={onDuplicate}
      onRemove={onRemove}
      onMoveUp={onMoveUp}
      onMoveDown={onMoveDown}
    >
      <div className="overflow-hidden rounded border border-slate-200 bg-white">
        <div className="grid grid-cols-2 border-b bg-muted/40 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
          <span>Component Name</span>
          <span className="text-right">Amount</span>
        </div>
        {section.fields
          .filter((f) => f.visible)
          .sort((a, b) => a.order - b.order)
          .map((field) => (
            <button
              key={field.id}
              type="button"
              className={cn(
                'grid w-full grid-cols-2 border-b px-2 py-1.5 text-left text-xs last:border-b-0 hover:bg-muted/50',
                selection?.kind === 'field' &&
                  selection.fieldId === field.id &&
                  'bg-primary/10',
              )}
              onClick={(e) => {
                e.stopPropagation();
                onSelectField(field.id);
              }}
            >
              <span>{field.label}</span>
              <span className="text-right font-medium">
                {showTokens
                  ? bindingToken(field.bindingKey)
                  : previewValues[field.bindingKey] ?? bindingToken(field.bindingKey)}
              </span>
            </button>
          ))}
        {section.showTotal ? (
          <div className="grid grid-cols-2 bg-muted/40 px-2 py-1.5 text-xs font-semibold">
            <span>{section.totalLabel || 'Total'}</span>
            <span className="text-right">
              {section.showCurrency ? metaCurrencyHint(section) : '—'}
            </span>
          </div>
        ) : null}
      </div>
    </CanvasSection>
  );
}

function metaCurrencyHint(section: GlobalPayrollPayslipSection) {
  const totalField = section.fields.find((f) =>
    f.bindingKey.toLowerCase().includes('total') || f.bindingKey.toLowerCase().includes('gross'),
  );
  return totalField ? bindingToken(totalField.bindingKey) : '{{Total}}';
}
