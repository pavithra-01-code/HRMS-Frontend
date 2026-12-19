import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Briefcase,
  CalendarCheck2,
  ClipboardList,
  Eye,
  FileStack,
  GitBranch,
  Globe,
  History,
  Pencil,
  Plus,
  Search,
  ScrollText,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';

import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { MetricCard } from '@/components/common/MetricCard';
import { PageShell } from '@/components/common/PageShell';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { atsApi, type AtsConfig } from '@/services/hrms/ats';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';

type SetupArea =
  | 'job'
  | 'source'
  | 'stage'
  | 'interview'
  | 'document'
  | 'offer'
  | 'notification'
  | 'career'
  | 'audit';

type SubTab = {
  id: string;
  label: string;
  category?: string;
  virtual?: 'positions' | 'departments';
};

type Draft = {
  category: string;
  code: string;
  name: string;
  description: string;
  prefix: string;
  separator: string;
  year: string;
  digits: string;
  applicableEntity: string;
  isActive: boolean;
  sortOrder: number;
  payloadExtra: string;
  hours: string;
  required: boolean;
  validityDays: string;
  steps: string;
  mode: string;
  enabled: boolean;
  requiresReferral: boolean;
  fieldType: string;
  formats: string;
  maxMb: string;
};

const AREAS: {
  id: SetupArea;
  label: string;
  icon: typeof Briefcase;
  tabs: SubTab[];
}[] = [
  {
    id: 'job',
    label: 'Job & Requisition',
    icon: ClipboardList,
    tabs: [
      { id: 'JobFormat', label: 'Job ID Format', category: 'JobFormat' },
      { id: 'HiringType', label: 'Hiring Types', category: 'HiringType' },
      { id: 'ApprovalRule', label: 'Approval Rules', category: 'ApprovalRule' },
      { id: 'RequisitionField', label: 'Requisition Fields', category: 'RequisitionField' },
      { id: 'positions', label: 'Positions', virtual: 'positions' },
      { id: 'JobPostingRule', label: 'Job Posting Rules', category: 'JobPostingRule' },
    ],
  },
  {
    id: 'source',
    label: 'Applicant Sources',
    icon: Users,
    tabs: [{ id: 'Source', label: 'Sources', category: 'Source' }],
  },
  {
    id: 'stage',
    label: 'Hiring Workflow',
    icon: GitBranch,
    tabs: [{ id: 'Stage', label: 'Stages', category: 'Stage' }],
  },
  {
    id: 'interview',
    label: 'Interview & Feedback',
    icon: CalendarCheck2,
    tabs: [{ id: 'InterviewSetup', label: 'Interview Setup', category: 'InterviewSetup' }],
  },
  {
    id: 'document',
    label: 'Document Requirements',
    icon: FileStack,
    tabs: [{ id: 'DocumentRequirement', label: 'Documents', category: 'DocumentRequirement' }],
  },
  {
    id: 'offer',
    label: 'Offer & Approval',
    icon: ScrollText,
    tabs: [{ id: 'OfferRule', label: 'Offer Rules', category: 'OfferRule' }],
  },
  {
    id: 'notification',
    label: 'Notifications & SLA',
    icon: Bell,
    tabs: [{ id: 'Notification', label: 'Notifications', category: 'Notification' }],
  },
  {
    id: 'career',
    label: 'Career Page',
    icon: Globe,
    tabs: [{ id: 'CareerPage', label: 'Career Page', category: 'CareerPage' }],
  },
  {
    id: 'audit',
    label: 'Version & Audit',
    icon: History,
    tabs: [{ id: 'Audit', label: 'Audit Trail' }],
  },
];

function blankDraft(category: string): Draft {
  return {
    category,
    code: '',
    name: '',
    description: '',
    prefix: 'JOB',
    separator: '-',
    year: 'YYYY',
    digits: '3',
    applicableEntity: 'All',
    isActive: true,
    sortOrder: 1,
    payloadExtra: '{}',
    hours: '24',
    required: true,
    validityDays: '7',
    steps: 'HR Approval',
    mode: 'Virtual',
    enabled: false,
    requiresReferral: false,
    fieldType: 'text',
    formats: 'pdf,jpg',
    maxMb: '5',
  };
}

function parsePayload(raw: string): Record<string, unknown> {
  try {
    return JSON.parse(raw || '{}') as Record<string, unknown>;
  } catch {
    return {};
  }
}

function readString(payload: Record<string, unknown>, key: string, fallback = '') {
  const value = payload[key];
  return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
    ? String(value)
    : fallback;
}

function toDraft(row: AtsConfig): Draft {
  const payload = parsePayload(row.payloadJson);
  const steps = Array.isArray(payload.steps) ? (payload.steps as string[]).join(', ') : readString(payload, 'steps', 'HR Approval');
  return {
    category: row.category,
    code: row.code,
    name: row.name,
    description: readString(payload, 'description'),
    prefix: readString(payload, 'prefix', 'JOB'),
    separator: readString(payload, 'separator', '-'),
    year: readString(payload, 'year', 'YYYY'),
    digits: readString(payload, 'digits', '3'),
    applicableEntity: readString(payload, 'applicableEntity', 'All'),
    isActive: row.isActive,
    sortOrder: row.sortOrder,
    payloadExtra: row.payloadJson,
    hours: readString(payload, 'hours', '24'),
    required: payload.required !== false,
    validityDays: readString(payload, 'validityDays', '7'),
    steps,
    mode: readString(payload, 'mode', 'Virtual'),
    enabled: payload.enabled === true,
    requiresReferral: payload.requiresReferral === true,
    fieldType: readString(payload, 'fieldType', 'text'),
    formats: readString(payload, 'formats', 'pdf,jpg'),
    maxMb: readString(payload, 'maxMb', '5'),
  };
}

function buildPayload(draft: Draft): string {
  if (draft.category === 'JobFormat') {
    return JSON.stringify({
      prefix: draft.prefix.trim() || 'JOB',
      separator: draft.separator || '-',
      year: draft.year || 'YYYY',
      digits: Number(draft.digits) || 3,
      description: draft.description.trim(),
      applicableEntity: draft.applicableEntity,
    });
  }
  if (draft.category === 'HiringType' || draft.category === 'ApprovalRule' || draft.category === 'JobPostingRule') {
    return JSON.stringify({
      description: draft.description.trim(),
      steps: draft.steps
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean),
      daysBeforeExternal: draft.category === 'JobPostingRule' ? Number(draft.hours) || 0 : undefined,
    });
  }
  if (draft.category === 'Source') {
    return JSON.stringify({ requiresReferral: draft.requiresReferral, description: draft.description.trim() });
  }
  if (draft.category === 'Stage') {
    return JSON.stringify({ sequence: draft.sortOrder, description: draft.description.trim() });
  }
  if (draft.category === 'InterviewSetup' || draft.category === 'Notification') {
    return JSON.stringify({
      mode: draft.mode,
      hours: Number(draft.hours) || 24,
      preventDuplicates: true,
      description: draft.description.trim(),
    });
  }
  if (draft.category === 'DocumentRequirement') {
    return JSON.stringify({
      required: draft.required,
      formats: draft.formats,
      maxMb: Number(draft.maxMb) || 5,
      description: draft.description.trim(),
    });
  }
  if (draft.category === 'OfferRule') {
    return JSON.stringify({
      steps: draft.steps
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean),
      validityDays: Number(draft.validityDays) || 7,
      description: draft.description.trim(),
    });
  }
  if (draft.category === 'CareerPage') {
    return JSON.stringify({ enabled: draft.enabled, description: draft.description.trim() });
  }
  if (draft.category === 'RequisitionField') {
    return JSON.stringify({
      required: draft.required,
      fieldType: draft.fieldType,
      description: draft.description.trim(),
    });
  }
  return draft.payloadExtra || '{}';
}

function previewJobId(draft: Draft) {
  const year = draft.year === 'YY' ? String(new Date().getFullYear()).slice(-2) : String(new Date().getFullYear());
  const digits = Math.max(1, Number(draft.digits) || 3);
  return `${draft.prefix.trim() || 'JOB'}${draft.separator || '-'}${year}${draft.separator || '-'}${'1'.padStart(digits, '0')}`;
}

function drawerTitle(category: string, editing: boolean) {
  const verb = editing ? 'Edit' : 'Add';
  const labels: Record<string, string> = {
    JobFormat: 'Job ID Format',
    HiringType: 'Hiring Type',
    ApprovalRule: 'Approval Rule',
    RequisitionField: 'Requisition Field',
    JobPostingRule: 'Job Posting Rule',
    Source: 'Applicant Source',
    Stage: 'Hiring Stage',
    InterviewSetup: 'Interview Setup',
    DocumentRequirement: 'Document Requirement',
    OfferRule: 'Offer Rule',
    Notification: 'Notification Rule',
    CareerPage: 'Career Page',
  };
  return `${verb} / Edit ${labels[category] ?? 'Configuration'}`;
}

export default function AtsConfigPage() {
  const client = useQueryClient();
  const [workspace, setWorkspace] = useState<'configuration' | 'setup'>('setup');
  const [area, setArea] = useState<SetupArea>('job');
  const [subTab, setSubTab] = useState('JobFormat');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [selected, setSelected] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [readOnly, setReadOnly] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [drawerTab, setDrawerTab] = useState('basic');

  const config = useQuery({ queryKey: ['ats', 'config'], queryFn: () => atsApi.config() });
  const lookups = useQuery({ queryKey: ['ats', 'lookups'], queryFn: atsApi.lookups });
  const audit = useQuery({
    queryKey: ['ats', 'audit'],
    queryFn: atsApi.audit,
    enabled: area === 'audit' || workspace === 'configuration',
  });

  const currentArea = AREAS.find((item) => item.id === area) ?? AREAS[0];
  const activeTab = currentArea.tabs.find((tab) => tab.id === subTab) ?? currentArea.tabs[0];

  useEffect(() => {
    setSubTab(currentArea.tabs[0]?.id ?? 'JobFormat');
    setSearch('');
    setStatus('all');
    setSelected([]);
  }, [area, currentArea.tabs]);

  const rows = useMemo(() => {
    const list = config.data ?? [];
    if (!activeTab.category) return [];
    return list
      .filter((row) => row.category === activeTab.category)
      .filter((row) => {
        const term = search.trim().toLowerCase();
        const matchesTerm =
          !term ||
          row.name.toLowerCase().includes(term) ||
          row.code.toLowerCase().includes(term) ||
          row.payloadJson.toLowerCase().includes(term);
        const matchesStatus =
          status === 'all' || (status === 'active' ? row.isActive : !row.isActive);
        return matchesTerm && matchesStatus;
      })
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
  }, [config.data, activeTab.category, search, status]);

  const countOf = (category: string) => (config.data ?? []).filter((row) => row.category === category).length;

  const stats = useMemo(() => {
    if (area === 'job') {
      return [
        { label: 'Hiring Types', value: countOf('HiringType'), tone: 'info' as const },
        { label: 'Approval Rules', value: countOf('ApprovalRule'), tone: 'violet' as const },
        { label: 'Job ID Formats', value: countOf('JobFormat'), tone: 'success' as const },
        { label: 'Designations', value: lookups.data?.designations.length ?? 0, tone: 'warning' as const },
        { label: 'Departments', value: lookups.data?.departments.length ?? 0, tone: 'neutral' as const },
      ];
    }
    if (area === 'source') return [{ label: 'Sources', value: countOf('Source'), tone: 'info' as const }];
    if (area === 'stage') return [{ label: 'Stages', value: countOf('Stage'), tone: 'info' as const }];
    if (area === 'interview') return [{ label: 'Interview setups', value: countOf('InterviewSetup'), tone: 'info' as const }];
    if (area === 'document') return [{ label: 'Document types', value: countOf('DocumentRequirement'), tone: 'info' as const }];
    if (area === 'offer') return [{ label: 'Offer rules', value: countOf('OfferRule'), tone: 'info' as const }];
    if (area === 'notification') return [{ label: 'Notification rules', value: countOf('Notification'), tone: 'info' as const }];
    if (area === 'career') return [{ label: 'Career pages', value: countOf('CareerPage'), tone: 'info' as const }];
    return [{ label: 'Audit events', value: audit.data?.length ?? 0, tone: 'neutral' as const }];
  }, [area, config.data, lookups.data, audit.data]);

  const save = useMutation({
    mutationFn: () => {
      if (!draft) throw new Error('Nothing to save');
      return atsApi.saveConfig(editingId, {
        category: draft.category,
        code: draft.code.trim(),
        name: draft.name.trim(),
        payloadJson: buildPayload(draft),
        isActive: draft.isActive,
        sortOrder: draft.sortOrder,
      });
    },
    onSuccess: async () => {
      notify.success('Configuration saved');
      setDraft(null);
      setEditingId(null);
      await client.invalidateQueries({ queryKey: ['ats'] });
    },
    onError: (error: Error) => notify.error(error.message || 'Could not save configuration'),
  });

  function openCreate() {
    if (!activeTab.category) return;
    setEditingId(null);
    setReadOnly(false);
    setDrawerTab('basic');
    setDraft(blankDraft(activeTab.category));
  }

  function openEdit(row: AtsConfig, viewOnly = false) {
    setEditingId(row.id);
    setReadOnly(viewOnly);
    setDrawerTab('basic');
    setDraft(toDraft(row));
  }

  const virtualRows =
    activeTab.virtual === 'positions'
      ? (lookups.data?.designations ?? []).map((item, index) => ({
          id: item.id,
          index: index + 1,
          name: item.name,
          code: item.code ?? '—',
          preview: item.name,
          description: 'Designation master',
          status: 'Active',
        }))
      : [];

  return (
    <PageShell title="ATS Configuration" description="Configure recruitment masters, workflow rules, and job setup.">
      <div className="flex gap-1 border-b">
        {(['configuration', 'setup'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            className={cn(
              'px-4 py-2.5 text-sm capitalize transition-colors',
              workspace === tab
                ? 'border-b-2 border-primary font-semibold text-primary'
                : 'text-muted-foreground hover:text-foreground',
            )}
            onClick={() => setWorkspace(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      {workspace === 'configuration' ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {AREAS.filter((item) => item.id !== 'audit').map((item) => {
              const count = item.tabs
                .filter((tab) => tab.category)
                .reduce((sum, tab) => sum + countOf(tab.category!), 0);
              return (
                <button
                  key={item.id}
                  type="button"
                  className="rounded-xl border bg-card p-4 text-left transition hover:border-primary/40"
                  onClick={() => {
                    setWorkspace('setup');
                    setArea(item.id);
                  }}
                >
                  <item.icon className="mb-2 size-5 text-primary" />
                  <div className="font-medium">{item.label}</div>
                  <div className="text-sm text-muted-foreground">{count} configured</div>
                </button>
              );
            })}
          </div>
          <section className="rounded-xl border bg-card p-4">
            <h2 className="mb-3 text-sm font-semibold">Recent configuration changes</h2>
            {(audit.data ?? []).length === 0 ? (
              <EmptyState title="No audit entries yet" description="Saved configuration changes will appear here." />
            ) : (
              <ul className="space-y-2 text-sm">
                {(audit.data ?? []).slice(0, 8).map((row) => (
                  <li key={row.id} className="flex flex-wrap gap-2 border-b border-border/60 pb-2 last:border-0">
                    <span className="font-medium">{row.category}</span>
                    <span className="text-muted-foreground">{row.action}</span>
                    <span className="ml-auto text-xs text-muted-foreground">{new Date(row.at).toLocaleString()}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {AREAS.map((item) => {
              const active = area === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={cn(
                    'flex min-w-[7.5rem] flex-col items-center gap-2 rounded-xl border px-3 py-3 text-center transition',
                    active
                      ? 'border-primary bg-primary/10 text-primary shadow-sm'
                      : 'bg-card text-muted-foreground hover:border-primary/30 hover:text-foreground',
                  )}
                  onClick={() => setArea(item.id)}
                >
                  <item.icon className={cn('size-5', active ? 'text-primary' : '')} />
                  <span className="text-xs leading-tight font-medium">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {stats.map((item) => (
              <MetricCard key={item.label} label={item.label} value={item.value} tone={item.tone} hint="Configured" />
            ))}
          </div>

          {area === 'audit' ? (
            config.isLoading || audit.isLoading ? (
              <LoadingState />
            ) : (
              <div className="overflow-x-auto rounded-xl border bg-card">
                <table className="w-full text-sm">
                  <thead className="bg-muted/40 text-left">
                    <tr>
                      {['When', 'Category', 'Action', 'Details'].map((head) => (
                        <th key={head} className="whitespace-nowrap px-3 py-2.5 font-medium">
                          {head}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(audit.data ?? []).map((row) => (
                      <tr key={row.id} className="border-t">
                        <td className="px-3 py-2.5 whitespace-nowrap">{new Date(row.at).toLocaleString()}</td>
                        <td className="px-3 py-2.5">{row.category}</td>
                        <td className="px-3 py-2.5">{row.action}</td>
                        <td className="max-w-md truncate px-3 py-2.5 text-muted-foreground">{row.updatedJson}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : (
            <>
              <Tabs value={activeTab.id} onValueChange={setSubTab} className="gap-4">
                <TabsList variant="soft" className="h-auto flex-wrap">
                  {currentArea.tabs.map((tab) => {
                    const count = tab.category
                      ? countOf(tab.category)
                      : tab.virtual === 'positions'
                        ? lookups.data?.designations.length ?? 0
                        : 0;
                    return (
                      <TabsTrigger key={tab.id} value={tab.id}>
                        {tab.label} ({count})
                      </TabsTrigger>
                    );
                  })}
                </TabsList>
                <TabsContent value={activeTab.id} className="space-y-3">
                  {config.isLoading ? (
                    <LoadingState />
                  ) : activeTab.virtual === 'positions' ? (
                    <VirtualTable
                      title="Positions"
                      rows={virtualRows}
                      empty="No designations found. Add them under Organization setup."
                    />
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="relative min-w-[14rem] flex-1">
                          <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
                          <Input
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search by name or code..."
                            className="pl-9"
                          />
                        </div>
                        <Select value={status} onValueChange={setStatus}>
                          <SelectTrigger className="w-36">
                            <SelectValue placeholder="Status" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Status</SelectItem>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="inactive">Inactive</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button type="button" onClick={openCreate}>
                          <Plus className="size-4" />
                          Add
                        </Button>
                      </div>

                      {rows.length === 0 ? (
                        <EmptyState
                          title={`No ${activeTab.label.toLowerCase()} yet`}
                          description="Add a configuration item to get started."
                          action={
                            <Button type="button" onClick={openCreate}>
                              Add {activeTab.label}
                            </Button>
                          }
                        />
                      ) : (
                        <div className="overflow-x-auto rounded-xl border bg-card">
                          <table className="w-full text-sm">
                            <thead className="bg-muted/40 text-left">
                              <tr>
                                <th className="w-10 px-3 py-2.5">
                                  <Checkbox
                                    checked={rows.length > 0 && rows.every((row) => selected.includes(row.id))}
                                    onCheckedChange={(value) =>
                                      setSelected(value === true ? rows.map((row) => row.id) : [])
                                    }
                                    aria-label="Select all"
                                  />
                                </th>
                                <th className="px-3 py-2.5 font-medium">#</th>
                                <th className="px-3 py-2.5 font-medium">Name</th>
                                <th className="px-3 py-2.5 font-medium">Code</th>
                                {activeTab.category === 'JobFormat' ? (
                                  <th className="px-3 py-2.5 font-medium">Job ID Preview</th>
                                ) : null}
                                <th className="px-3 py-2.5 font-medium">Description</th>
                                <th className="px-3 py-2.5 font-medium">Status</th>
                                <th className="px-3 py-2.5 text-right font-medium">Actions</th>
                              </tr>
                            </thead>
                            <tbody>
                              {rows.map((row, index) => {
                                const payload = parsePayload(row.payloadJson);
                                const description = readString(payload, 'description', '—');
                                const preview =
                                  activeTab.category === 'JobFormat'
                                    ? previewJobId(toDraft(row))
                                    : null;
                                return (
                                  <tr key={row.id} className="border-t">
                                    <td className="px-3 py-2.5">
                                      <Checkbox
                                        checked={selected.includes(row.id)}
                                        onCheckedChange={(value) =>
                                          setSelected((current) =>
                                            value === true
                                              ? [...current, row.id]
                                              : current.filter((id) => id !== row.id),
                                          )
                                        }
                                        aria-label={`Select ${row.name}`}
                                      />
                                    </td>
                                    <td className="px-3 py-2.5 text-muted-foreground">{index + 1}</td>
                                    <td className="px-3 py-2.5 font-medium">{row.name}</td>
                                    <td className="px-3 py-2.5">{row.code}</td>
                                    {preview ? (
                                      <td className="px-3 py-2.5">
                                        <code className="rounded bg-primary/10 px-2 py-0.5 text-xs text-primary">
                                          {preview}
                                        </code>
                                      </td>
                                    ) : null}
                                    <td className="max-w-xs truncate px-3 py-2.5 text-muted-foreground">
                                      {description}
                                    </td>
                                    <td className="px-3 py-2.5">
                                      <StatusBadge
                                        label={row.isActive ? 'Active' : 'Inactive'}
                                        tone={row.isActive ? 'success' : 'neutral'}
                                      />
                                    </td>
                                    <td className="px-3 py-2.5">
                                      <div className="flex justify-end gap-1">
                                        <Button
                                          type="button"
                                          size="icon"
                                          variant="ghost"
                                          aria-label={`View ${row.name}`}
                                          onClick={() => openEdit(row, true)}
                                        >
                                          <Eye className="size-4" />
                                        </Button>
                                        <Button
                                          type="button"
                                          size="icon"
                                          variant="ghost"
                                          aria-label={`Edit ${row.name}`}
                                          onClick={() => openEdit(row)}
                                        >
                                          <Pencil className="size-4" />
                                        </Button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </>
                  )}
                </TabsContent>
              </Tabs>
            </>
          )}
        </div>
      )}

      <Sheet open={!!draft} onOpenChange={(next) => !next && setDraft(null)}>
        <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-xl">
          <SheetHeader className="border-b px-4 py-3">
            <SheetTitle>{draft ? drawerTitle(draft.category, Boolean(editingId)) : 'Configuration'}</SheetTitle>
          </SheetHeader>
          {draft ? (
            <>
              <div className="flex gap-1 border-b px-4">
                {[
                  { id: 'basic', label: 'Basic Details' },
                  { id: 'advanced', label: 'Advanced' },
                  { id: 'audit', label: 'Audit' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    className={cn(
                      'px-3 py-2.5 text-sm',
                      drawerTab === tab.id
                        ? 'border-b-2 border-primary font-medium text-primary'
                        : 'text-muted-foreground',
                    )}
                    onClick={() => setDrawerTab(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
                {drawerTab === 'basic' ? (
                  <>
                    <section className="space-y-3">
                      <h3 className="text-sm font-semibold">Format Details</h3>
                      <Field label="Name">
                        <Input
                          value={draft.name}
                          disabled={readOnly}
                          onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                        />
                      </Field>
                      <Field label="Code">
                        <Input
                          value={draft.code}
                          disabled={readOnly || Boolean(editingId)}
                          onChange={(event) => setDraft({ ...draft, code: event.target.value.toUpperCase() })}
                        />
                      </Field>
                      <Field label="Description">
                        <Textarea
                          rows={3}
                          value={draft.description}
                          disabled={readOnly}
                          onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                        />
                      </Field>
                    </section>

                    {draft.category === 'JobFormat' ? (
                      <section className="space-y-3">
                        <h3 className="text-sm font-semibold">Job ID Structure</h3>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <Field label="Prefix">
                            <Input
                              value={draft.prefix}
                              disabled={readOnly}
                              onChange={(event) => setDraft({ ...draft, prefix: event.target.value.toUpperCase() })}
                            />
                          </Field>
                          <Field label="Separator">
                            <Select
                              value={draft.separator}
                              disabled={readOnly}
                              onValueChange={(value) => setDraft({ ...draft, separator: value })}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="-">Hyphen (-)</SelectItem>
                                <SelectItem value="_">Underscore (_)</SelectItem>
                                <SelectItem value="/">Slash (/)</SelectItem>
                              </SelectContent>
                            </Select>
                          </Field>
                          <Field label="Year Format">
                            <Select
                              value={draft.year}
                              disabled={readOnly}
                              onValueChange={(value) => setDraft({ ...draft, year: value })}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="YYYY">YYYY</SelectItem>
                                <SelectItem value="YY">YY</SelectItem>
                              </SelectContent>
                            </Select>
                          </Field>
                          <Field label="Running Number">
                            <Select
                              value={draft.digits}
                              disabled={readOnly}
                              onValueChange={(value) => setDraft({ ...draft, digits: value })}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="2">2 Digit</SelectItem>
                                <SelectItem value="3">3 Digit</SelectItem>
                                <SelectItem value="4">4 Digit</SelectItem>
                              </SelectContent>
                            </Select>
                          </Field>
                        </div>
                        <div className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-5 text-center">
                          <div className="text-xs font-medium tracking-wide text-primary uppercase">Job ID Preview</div>
                          <div className="mt-1 text-2xl font-semibold tracking-wide text-primary">
                            {previewJobId(draft)}
                          </div>
                        </div>
                      </section>
                    ) : null}

                    {draft.category === 'InterviewSetup' || draft.category === 'Notification' ? (
                      <div className="grid gap-3 sm:grid-cols-2">
                        {draft.category === 'InterviewSetup' ? (
                          <Field label="Mode">
                            <Select
                              value={draft.mode}
                              disabled={readOnly}
                              onValueChange={(value) => setDraft({ ...draft, mode: value })}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Virtual">Virtual</SelectItem>
                                <SelectItem value="Onsite">Onsite</SelectItem>
                                <SelectItem value="Hybrid">Hybrid</SelectItem>
                              </SelectContent>
                            </Select>
                          </Field>
                        ) : null}
                        <Field label="SLA hours">
                          <Input
                            type="number"
                            value={draft.hours}
                            disabled={readOnly}
                            onChange={(event) => setDraft({ ...draft, hours: event.target.value })}
                          />
                        </Field>
                      </div>
                    ) : null}

                    {draft.category === 'DocumentRequirement' || draft.category === 'RequisitionField' ? (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="flex items-center gap-2 text-sm">
                          <Checkbox
                            checked={draft.required}
                            disabled={readOnly}
                            onCheckedChange={(value) => setDraft({ ...draft, required: value === true })}
                          />
                          Required
                        </label>
                        {draft.category === 'RequisitionField' ? (
                          <Field label="Field type">
                            <Select
                              value={draft.fieldType}
                              disabled={readOnly}
                              onValueChange={(value) => setDraft({ ...draft, fieldType: value })}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="text">Text</SelectItem>
                                <SelectItem value="textarea">Textarea</SelectItem>
                                <SelectItem value="number">Number</SelectItem>
                                <SelectItem value="date">Date</SelectItem>
                                <SelectItem value="employee">Employee</SelectItem>
                              </SelectContent>
                            </Select>
                          </Field>
                        ) : (
                          <>
                            <Field label="Formats">
                              <Input
                                value={draft.formats}
                                disabled={readOnly}
                                onChange={(event) => setDraft({ ...draft, formats: event.target.value })}
                              />
                            </Field>
                            <Field label="Max MB">
                              <Input
                                type="number"
                                value={draft.maxMb}
                                disabled={readOnly}
                                onChange={(event) => setDraft({ ...draft, maxMb: event.target.value })}
                              />
                            </Field>
                          </>
                        )}
                      </div>
                    ) : null}

                    {draft.category === 'OfferRule' || draft.category === 'ApprovalRule' ? (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="Approval steps">
                          <Input
                            value={draft.steps}
                            disabled={readOnly}
                            placeholder="Hiring Manager, HR"
                            onChange={(event) => setDraft({ ...draft, steps: event.target.value })}
                          />
                        </Field>
                        {draft.category === 'OfferRule' ? (
                          <Field label="Validity days">
                            <Input
                              type="number"
                              value={draft.validityDays}
                              disabled={readOnly}
                              onChange={(event) => setDraft({ ...draft, validityDays: event.target.value })}
                            />
                          </Field>
                        ) : null}
                      </div>
                    ) : null}

                    {draft.category === 'Source' ? (
                      <label className="flex items-center gap-2 text-sm">
                        <Checkbox
                          checked={draft.requiresReferral}
                          disabled={readOnly}
                          onCheckedChange={(value) => setDraft({ ...draft, requiresReferral: value === true })}
                        />
                        Requires employee referral
                      </label>
                    ) : null}

                    {draft.category === 'CareerPage' ? (
                      <label className="flex items-center gap-2 text-sm">
                        <Checkbox
                          checked={draft.enabled}
                          disabled={readOnly}
                          onCheckedChange={(value) => setDraft({ ...draft, enabled: value === true })}
                        />
                        Career page enabled
                      </label>
                    ) : null}

                    <section className="grid gap-3 sm:grid-cols-2">
                      <Field label="Applicable Entity">
                        <Select
                          value={draft.applicableEntity}
                          disabled={readOnly}
                          onValueChange={(value) => setDraft({ ...draft, applicableEntity: value })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="All">All Entities</SelectItem>
                            <SelectItem value="Company">Company</SelectItem>
                            <SelectItem value="Department">Department</SelectItem>
                          </SelectContent>
                        </Select>
                      </Field>
                      <Field label="Status">
                        <Select
                          value={draft.isActive ? 'active' : 'inactive'}
                          disabled={readOnly}
                          onValueChange={(value) => setDraft({ ...draft, isActive: value === 'active' })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="inactive">Inactive</SelectItem>
                          </SelectContent>
                        </Select>
                      </Field>
                    </section>
                  </>
                ) : null}

                {drawerTab === 'advanced' ? (
                  <div className="space-y-3">
                    <Field label="Sort order">
                      <Input
                        type="number"
                        value={draft.sortOrder}
                        disabled={readOnly}
                        onChange={(event) => setDraft({ ...draft, sortOrder: Number(event.target.value) || 1 })}
                      />
                    </Field>
                    <Field label="Raw payload (JSON)">
                      <Textarea
                        rows={10}
                        className="font-mono text-xs"
                        value={buildPayload(draft)}
                        disabled
                      />
                    </Field>
                  </div>
                ) : null}

                {drawerTab === 'audit' ? (
                  <EmptyState
                    title="Audit details"
                    description="Company-wide configuration changes are listed under Version & Audit."
                  />
                ) : null}
              </div>
              <SheetFooter className="flex-row justify-end gap-2 border-t p-4">
                <Button type="button" variant="outline" onClick={() => setDraft(null)}>
                  Cancel
                </Button>
                {!readOnly ? (
                  <Button type="button" disabled={save.isPending} onClick={() => save.mutate()}>
                    {save.isPending ? 'Saving…' : 'Save Configuration'}
                  </Button>
                ) : null}
              </SheetFooter>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </PageShell>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

function VirtualTable({
  title,
  rows,
  empty,
}: {
  title: string;
  rows: { id: string; index: number; name: string; code: string; preview: string; description: string; status: string }[];
  empty: string;
}) {
  if (rows.length === 0) return <EmptyState title={`No ${title.toLowerCase()}`} description={empty} />;
  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <table className="w-full text-sm">
        <thead className="bg-muted/40 text-left">
          <tr>
            {['#', 'Name', 'Code', 'Description', 'Status'].map((head) => (
              <th key={head} className="whitespace-nowrap px-3 py-2.5 font-medium">
                {head}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-t">
              <td className="px-3 py-2.5 text-muted-foreground">{row.index}</td>
              <td className="px-3 py-2.5 font-medium">{row.name}</td>
              <td className="px-3 py-2.5">{row.code}</td>
              <td className="px-3 py-2.5 text-muted-foreground">{row.description}</td>
              <td className="px-3 py-2.5">
                <StatusBadge label={row.status} tone="success" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
