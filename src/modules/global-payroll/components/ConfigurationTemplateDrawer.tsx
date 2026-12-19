import {
  CheckCircle2,
  Clock3,
  Component,
  FileSpreadsheet,
  Gavel,
  UserCheck,
} from 'lucide-react';
import { useState } from 'react';

import { LoadingState } from '@/components/feedback/LoadingState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getErrorMessage } from '@/services/api/apiErrorHandler';

import {
  useAssignTemplate,
  useCreateTemplateVersion,
  useGlobalPayrollLegalEntities,
  useGlobalPayrollTemplate,
  useTemplateLifecycle,
} from '../hooks/useGlobalPayroll';
import {
  configurationStatusLabel,
  configurationStatusTone,
  countryFlagEmoji,
  formatShortDate,
  frequencyLabel,
  templateStatusTone,
} from '../utils/status';

interface ConfigurationTemplateDrawerProps {
  templateId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (id: string) => void;
  initialTab?: string;
}

function DetailRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="grid grid-cols-[140px_1fr] gap-2 border-b border-border/60 py-2 text-sm last:border-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium break-words text-foreground">{value || '—'}</dd>
    </div>
  );
}

const LIFECYCLE_STEPS = ['Draft', 'Validated', 'Approved', 'Published'] as const;

function lifecycleIndex(status: string): number {
  const n = status.replace(/\s+/g, '').toLowerCase();
  if (n === 'validated') return 1;
  if (n === 'approved') return 2;
  if (n === 'published' || n === 'active') return 3;
  return 0;
}

export function ConfigurationTemplateDrawer({
  templateId,
  open,
  onOpenChange,
  onEdit,
  initialTab = 'overview',
}: ConfigurationTemplateDrawerProps) {
  const detail = useGlobalPayrollTemplate(open ? templateId : null);
  const lifecycle = useTemplateLifecycle();
  const createVersion = useCreateTemplateVersion();
  const assignTemplate = useAssignTemplate();
  const legalEntities = useGlobalPayrollLegalEntities();
  const [actionError, setActionError] = useState<string | null>(null);
  const [assignMessage, setAssignMessage] = useState<string | null>(null);

  const template = detail.data;
  const percent = Math.max(0, Math.min(100, template?.percentComplete ?? 0));
  const stepIndex = template ? lifecycleIndex(template.status) : 0;

  async function runLifecycle(action: 'validate' | 'approve' | 'publish' | 'archive') {
    if (!template) return;
    setActionError(null);
    try {
      await lifecycle.mutateAsync({ id: template.id, action });
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  }

  async function onNewVersion() {
    if (!template) return;
    setActionError(null);
    try {
      await createVersion.mutateAsync({
        id: template.id,
        payload: {
          notes: 'New draft version created from current configuration.',
          sourceVersionId: template.currentVersionId,
        },
      });
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  }

  async function onAssignFirst() {
    if (!template) return;
    const candidate = (legalEntities.data ?? []).find(
      (e) => e.organizationId === template.organizationId && e.countryCode === template.countryCode,
    );
    if (!candidate) {
      setAssignMessage('No matching legal entity found for this organization and country.');
      return;
    }
    setActionError(null);
    setAssignMessage(null);
    try {
      await assignTemplate.mutateAsync({
        id: template.id,
        payload: {
          legalEntityId: candidate.id,
          versionId: template.currentVersionId,
          confirmReplaceExisting: true,
        },
      });
      setAssignMessage(`Assigned to ${candidate.name}.`);
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full gap-0 p-0 sm:max-w-[520px]"
        overlayClassName="bg-black/40"
      >
        <SheetHeader className="space-y-2 border-b px-6 py-4">
          <div className="flex items-start gap-2.5 pr-6">
            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-lg">
              {template ? countryFlagEmoji(template.countryCode) : '📋'}
            </span>
            <div className="min-w-0">
              <SheetTitle className="text-base leading-snug">
                {template?.name ?? 'Configuration Template'}
              </SheetTitle>
              <SheetDescription className="text-xs">
                {template
                  ? `${template.code} · ${template.organizationName} · ${template.countryPackVersionLabel} (${template.status})`
                  : 'Loading template…'}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {detail.isLoading ? (
            <div className="p-4">
              <LoadingState />
            </div>
          ) : null}

          {detail.isError ? (
            <p className="m-4 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
              Unable to load configuration template details.
            </p>
          ) : null}

          {template ? (
            <Tabs
              key={`${template.id}-${initialTab}`}
              defaultValue={initialTab}
              className="flex min-h-0 flex-1 flex-col gap-0"
            >
              <div className="border-b px-6 pt-2">
                <TabsList
                  variant="line"
                  className="h-9 w-full justify-start gap-0 overflow-x-auto rounded-none bg-transparent p-0"
                >
                  <TabsTrigger value="overview" className="shrink-0 rounded-none px-2.5 text-xs">
                    Overview
                  </TabsTrigger>
                  <TabsTrigger value="components" className="shrink-0 rounded-none px-2.5 text-xs">
                    Components
                  </TabsTrigger>
                  <TabsTrigger value="formulas" className="shrink-0 rounded-none px-2.5 text-xs">
                    Formulas
                  </TabsTrigger>
                  <TabsTrigger value="structures" className="shrink-0 rounded-none px-2.5 text-xs">
                    Salary Structures
                  </TabsTrigger>
                  <TabsTrigger value="policies" className="shrink-0 rounded-none px-2.5 text-xs">
                    Policies
                  </TabsTrigger>
                  <TabsTrigger value="eligibility" className="shrink-0 rounded-none px-2.5 text-xs">
                    Eligibility
                  </TabsTrigger>
                  <TabsTrigger value="legal-entities" className="shrink-0 rounded-none px-2.5 text-xs">
                    Legal Entities
                  </TabsTrigger>
                  <TabsTrigger value="versions" className="shrink-0 rounded-none px-2.5 text-xs">
                    Versions
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto">
                <TabsContent value="overview" className="mt-0 space-y-3 p-6">
                  <div className="rounded-xl border bg-muted/20 p-3">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                        Status
                      </p>
                      <StatusBadge
                        label={template.status}
                        tone={templateStatusTone(template.status)}
                      />
                    </div>
                    <dl>
                      <DetailRow label="Version" value={template.currentVersionLabel} />
                      <DetailRow label="Country Pack" value={template.countryPackName} />
                      <DetailRow
                        label="Pack Version"
                        value={template.countryPackVersionLabel}
                      />
                      <DetailRow label="Created" value={formatShortDate(template.createdDate)} />
                      <DetailRow label="Updated" value={formatShortDate(template.lastUpdated)} />
                    </dl>
                  </div>

                  <div className="rounded-xl border p-3">
                    <p className="mb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                      Metadata
                    </p>
                    <dl>
                      <DetailRow label="Organization" value={template.organizationName} />
                      <DetailRow label="Legal Entity" value={template.legalEntityName} />
                      <DetailRow label="Country" value={template.countryName} />
                      <DetailRow label="Currency" value={template.currencyCode} />
                      <DetailRow
                        label="Payroll Frequency"
                        value={frequencyLabel(template.defaultPayrollFrequency)}
                      />
                      <DetailRow label="Effective From" value={formatShortDate(template.effectiveFrom)} />
                      <DetailRow label="Effective To" value={formatShortDate(template.effectiveTo)} />
                      <DetailRow
                        label="Assigned Employees"
                        value={String(template.assignedEmployeeCount)}
                      />
                    </dl>
                  </div>

                  <div className="rounded-xl border p-3">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                        Readiness
                      </p>
                      <span className="text-xs font-medium tabular-nums text-muted-foreground">
                        {percent}%
                      </span>
                    </div>
                    <div className="mb-2 h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                      {percent >= 100 ? (
                        <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
                      ) : (
                        <Clock3 className="mt-0.5 size-3.5 shrink-0" />
                      )}
                      <span>{template.readinessMessage}</span>
                    </p>
                    <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                      <div className="rounded-lg bg-muted/40 px-2 py-2">
                        <p className="text-sm font-semibold tabular-nums">{template.componentCount}</p>
                        <p className="text-[11px] text-muted-foreground">Components</p>
                      </div>
                      <div className="rounded-lg bg-muted/40 px-2 py-2">
                        <p className="text-sm font-semibold tabular-nums">{template.formulaCount}</p>
                        <p className="text-[11px] text-muted-foreground">Formulas</p>
                      </div>
                      <div className="rounded-lg bg-muted/40 px-2 py-2">
                        <p className="text-sm font-semibold tabular-nums">{template.structureCount}</p>
                        <p className="text-[11px] text-muted-foreground">Structures</p>
                      </div>
                      <div className="rounded-lg bg-muted/40 px-2 py-2">
                        <p className="text-sm font-semibold tabular-nums">{template.policyCount}</p>
                        <p className="text-[11px] text-muted-foreground">Policies</p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border p-3">
                    <p className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                      Lifecycle
                    </p>
                    <div className="flex flex-wrap items-center gap-1 text-xs">
                      {LIFECYCLE_STEPS.map((step, index) => (
                        <span key={step} className="flex items-center gap-1">
                          <span
                            className={
                              index <= stepIndex
                                ? 'font-semibold text-primary'
                                : 'text-muted-foreground'
                            }
                          >
                            {step}
                          </span>
                          {index < LIFECYCLE_STEPS.length - 1 ? (
                            <span className="text-muted-foreground">→</span>
                          ) : null}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border p-3">
                    <p className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                      Recent Activity
                    </p>
                    <ul className="space-y-2">
                      {(template.activities ?? []).slice(0, 5).map((item) => (
                        <li key={item.id} className="text-sm">
                          <p className="font-medium">{item.summary}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatShortDate(item.createdDate)}
                          </p>
                        </li>
                      ))}
                      {(template.activities ?? []).length === 0 ? (
                        <li className="text-sm text-muted-foreground">No activity yet.</li>
                      ) : null}
                    </ul>
                  </div>
                </TabsContent>

                <TabsContent value="components" className="mt-0 space-y-3 p-6">
                  {(template.components ?? []).length === 0 ? (
                    <p className="text-sm text-muted-foreground">No components configured.</p>
                  ) : (
                    (template.components ?? []).map((item) => (
                      <div key={item.id} className="rounded-xl border px-3 py-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <Component className="size-3.5 shrink-0 text-primary" />
                              <p className="text-sm font-medium">{item.componentName}</p>
                            </div>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {item.componentCode} · {item.category}
                              {item.formulaReference ? ` · ${item.formulaReference}` : ''}
                            </p>
                          </div>
                          <StatusBadge label={item.status} tone={templateStatusTone(item.status)} />
                        </div>
                      </div>
                    ))
                  )}
                </TabsContent>

                <TabsContent value="formulas" className="mt-0 space-y-3 p-6">
                  {(template.formulas ?? []).map((item) => (
                    <div key={item.id} className="rounded-xl border px-3 py-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-medium">{item.formulaName}</p>
                          <p className="text-xs text-muted-foreground">
                            {item.formulaVersion} · {item.formulaType}
                            {item.mappedComponentCode ? ` · ${item.mappedComponentCode}` : ''}
                          </p>
                        </div>
                        <StatusBadge label={item.status} tone={templateStatusTone(item.status)} />
                      </div>
                    </div>
                  ))}
                  {(template.formulas ?? []).length === 0 ? (
                    <p className="text-sm text-muted-foreground">No formulas mapped.</p>
                  ) : null}
                </TabsContent>

                <TabsContent value="structures" className="mt-0 space-y-3 p-6">
                  {(template.salaryStructures ?? []).map((item) => (
                    <div key={item.id} className="rounded-xl border px-3 py-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <FileSpreadsheet className="size-3.5 text-primary" />
                            <p className="text-sm font-medium">{item.structureName}</p>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {item.structureCode}
                            {item.employeeCategory ? ` · ${item.employeeCategory}` : ''}
                          </p>
                        </div>
                        <StatusBadge label={item.status} tone={templateStatusTone(item.status)} />
                      </div>
                    </div>
                  ))}
                  {(template.salaryStructures ?? []).length === 0 ? (
                    <p className="text-sm text-muted-foreground">No salary structures.</p>
                  ) : null}
                </TabsContent>

                <TabsContent value="policies" className="mt-0 space-y-3 p-6">
                  {(template.policies ?? []).map((item) => (
                    <div key={item.id} className="rounded-xl border px-3 py-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <Gavel className="size-3.5 text-primary" />
                            <p className="text-sm font-medium">{item.policyName}</p>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {item.policyKey}
                            {item.policyValue ? ` · ${item.policyValue}` : ''}
                          </p>
                        </div>
                        <StatusBadge label={item.status} tone={templateStatusTone(item.status)} />
                      </div>
                    </div>
                  ))}
                  {(template.policies ?? []).length === 0 ? (
                    <p className="text-sm text-muted-foreground">No policies mapped.</p>
                  ) : null}
                </TabsContent>

                <TabsContent value="eligibility" className="mt-0 space-y-3 p-6">
                  {(template.eligibilityRules ?? []).map((item) => (
                    <div key={item.id} className="rounded-xl border px-3 py-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <UserCheck className="size-3.5 text-primary" />
                            <p className="text-sm font-medium">{item.ruleKey}</p>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {item.ruleType}
                            {item.summary ? ` · ${item.summary}` : ''}
                          </p>
                        </div>
                        <StatusBadge label={item.status} tone={templateStatusTone(item.status)} />
                      </div>
                    </div>
                  ))}
                  {(template.eligibilityRules ?? []).length === 0 ? (
                    <p className="text-sm text-muted-foreground">No eligibility rules.</p>
                  ) : null}
                </TabsContent>

                <TabsContent value="legal-entities" className="mt-0 space-y-3 p-6">
                  {(template.legalEntities ?? []).length === 0 ? (
                    <p className="rounded-xl border border-dashed px-3 py-8 text-center text-sm text-muted-foreground">
                      No legal entities assigned to this template yet.
                    </p>
                  ) : (
                    (template.legalEntities ?? []).map((entity) => (
                      <div key={entity.id} className="rounded-xl border px-3 py-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{entity.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {entity.code} · {entity.organizationName}
                            </p>
                          </div>
                          <StatusBadge
                            label={configurationStatusLabel(entity.configurationStatus)}
                            tone={configurationStatusTone(entity.configurationStatus)}
                          />
                        </div>
                      </div>
                    ))
                  )}
                </TabsContent>

                <TabsContent value="versions" className="mt-0 space-y-3 p-6">
                  {(template.versions ?? []).map((version) => (
                    <div key={version.id} className="rounded-xl border px-3 py-2.5">
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold">{version.versionLabel}</p>
                        <StatusBadge
                          label={version.status}
                          tone={templateStatusTone(version.status)}
                        />
                      </div>
                      <dl className="text-xs text-muted-foreground">
                        <div className="flex justify-between gap-2 py-0.5">
                          <dt>Pack Version</dt>
                          <dd>{version.countryPackVersionLabel}</dd>
                        </div>
                        <div className="flex justify-between gap-2 py-0.5">
                          <dt>Effective From</dt>
                          <dd>{formatShortDate(version.effectiveFrom)}</dd>
                        </div>
                        <div className="flex justify-between gap-2 py-0.5">
                          <dt>Published</dt>
                          <dd>{formatShortDate(version.publishedDate)}</dd>
                        </div>
                      </dl>
                    </div>
                  ))}
                </TabsContent>
              </div>

              <div className="space-y-2 border-t px-4 py-3">
                {actionError ? (
                  <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs">
                    {actionError}
                  </p>
                ) : null}
                {assignMessage ? (
                  <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs">
                    {assignMessage}
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => onEdit(template.id)}>
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={lifecycle.isPending}
                    onClick={() => runLifecycle('validate')}
                  >
                    Validate
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={lifecycle.isPending}
                    onClick={() => runLifecycle('approve')}
                  >
                    Approve
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={lifecycle.isPending}
                    onClick={() => runLifecycle('publish')}
                  >
                    Publish
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={createVersion.isPending}
                    onClick={onNewVersion}
                  >
                    New Version
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={assignTemplate.isPending}
                    onClick={onAssignFirst}
                  >
                    Assign
                  </Button>
                </div>
              </div>
            </Tabs>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}