import { CheckCircle2, Clock3, Layers3 } from 'lucide-react';
import { useMemo, useState } from 'react';

import { LoadingState } from '@/components/feedback/LoadingState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getErrorMessage } from '@/services/api/apiErrorHandler';

import {
  useAssignCountryPack,
  useCountryPackLifecycle,
  useCreateCountryPackVersion,
  useGlobalPayrollCountryPack,
  useGlobalPayrollLegalEntities,
} from '../hooks/useGlobalPayroll';
import {
  configurationStatusLabel,
  configurationStatusTone,
  countryFlagEmoji,
  countryPackStatusTone,
  formatShortDate,
  frequencyLabel,
} from '../utils/status';
import { CountryPackFieldSchemaEditor } from './CountryPackFieldSchemaEditor';

interface CountryPackDrawerProps {
  countryPackId: string | null;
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

export function CountryPackDrawer({
  countryPackId,
  open,
  onOpenChange,
  onEdit,
  initialTab = 'overview',
}: CountryPackDrawerProps) {
  const detail = useGlobalPayrollCountryPack(open ? countryPackId : null);
  const lifecycle = useCountryPackLifecycle();
  const createVersion = useCreateCountryPackVersion();
  const assignPack = useAssignCountryPack();
  const legalEntities = useGlobalPayrollLegalEntities();
  const [actionError, setActionError] = useState<string | null>(null);
  const [assignMessage, setAssignMessage] = useState<string | null>(null);
  const [assignLegalEntityId, setAssignLegalEntityId] = useState('');
  const pack = detail.data;
  const percent = Math.max(0, Math.min(100, pack?.percentComplete ?? 0));

  const assignVersionId = useMemo(() => {
    if (!pack) return null;
    const versions = pack.versions ?? [];
    const draft = versions.find(
      (v) =>
        !v.isImmutable &&
        (v.status === 'Draft' || v.status === 'Validation' || v.status === 'Review'),
    );
    if (draft?.id) return draft.id;
    const published = versions.find((v) => v.status === 'Published');
    if (published?.id) return published.id;
    return pack.currentVersionId ?? null;
  }, [pack]);

  const assignableEntities = useMemo(() => {
    if (!pack) return [];
    const assignedIds = new Set((pack.legalEntities ?? []).map((e) => e.id));
    return (legalEntities.data ?? []).filter(
      (e) =>
        e.countryCode === pack.countryCode &&
        e.currencyCode === pack.currencyCode &&
        e.status === 'Active' &&
        !assignedIds.has(e.id),
    );
  }, [pack, legalEntities.data]);

  async function runLifecycle(action: 'validate' | 'approve' | 'publish') {
    if (!pack) return;
    setActionError(null);
    try {
      await lifecycle.mutateAsync({ id: pack.id, action });
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  }

  async function onNewVersion() {
    if (!pack) return;
    setActionError(null);
    try {
      await createVersion.mutateAsync({
        id: pack.id,
        payload: {
          notes: 'New draft version created from published configuration.',
          sourceVersionId: pack.currentVersionId,
        },
      });
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  }

  async function onAssignLegalEntity() {
    if (!pack || !assignLegalEntityId) return;
    if (!assignVersionId) {
      setActionError('A draft or published pack version is required before assigning.');
      return;
    }
    const entity = assignableEntities.find((e) => e.id === assignLegalEntityId);
    setActionError(null);
    setAssignMessage(null);
    try {
      await assignPack.mutateAsync({
        id: pack.id,
        payload: {
          legalEntityId: assignLegalEntityId,
          versionId: assignVersionId,
          confirmReplaceExisting: true,
          notes: 'Assigned from Country Pack Legal Entities tab.',
        },
      });
      setAssignMessage(entity ? `Assigned to ${entity.name}.` : 'Legal entity assigned.');
      setAssignLegalEntityId('');
      await detail.refetch();
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full gap-0 p-0 sm:max-w-[460px]"
        overlayClassName="bg-black/40"
      >
        <SheetHeader className="space-y-2 border-b px-4 py-3">
          <div className="flex items-start gap-2.5 pr-6">
            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-lg">
              {pack ? countryFlagEmoji(pack.countryCode) : '🌐'}
            </span>
            <div className="min-w-0">
              <SheetTitle className="text-base leading-snug">
                {pack?.name ?? 'Country Pack'}
              </SheetTitle>
              <SheetDescription className="text-xs">
                {pack
                  ? `${pack.countryCode === 'GB' ? 'UK' : pack.countryCode} · ${pack.currencyCode} · Version ${pack.currentVersionLabel} (${pack.status})`
                  : 'Loading country pack…'}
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
              Unable to load country pack details.
            </p>
          ) : null}

          {pack ? (
            <Tabs
              key={`${pack.id}-${initialTab}`}
              defaultValue={initialTab}
              className="flex min-h-0 flex-1 flex-col gap-0"
            >
              <div className="border-b px-4 pt-2">
                <TabsList
                  variant="line"
                  className="h-9 w-full justify-start rounded-none bg-transparent p-0"
                >
                  <TabsTrigger value="overview" className="rounded-none px-3">
                    Overview
                  </TabsTrigger>
                  <TabsTrigger value="configuration" className="rounded-none px-3">
                    Configuration
                  </TabsTrigger>
                  <TabsTrigger value="field-schema" className="rounded-none px-3">
                    Field Schema
                  </TabsTrigger>
                  <TabsTrigger value="legal-entities" className="rounded-none px-3">
                    Legal Entities
                  </TabsTrigger>
                  <TabsTrigger value="versions" className="rounded-none px-3">
                    Version History
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto">
                <TabsContent value="overview" className="mt-0 space-y-3 p-4">
                  <div className="rounded-xl border bg-muted/20 p-3">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                        Status
                      </p>
                      <StatusBadge
                        label={pack.status}
                        tone={countryPackStatusTone(pack.status)}
                      />
                    </div>
                    <dl>
                      <DetailRow label="Version" value={pack.currentVersionLabel} />
                      <DetailRow label="Created" value={formatShortDate(pack.createdDate)} />
                      <DetailRow label="Updated" value={formatShortDate(pack.lastUpdated)} />
                    </dl>
                  </div>

                  <div className="rounded-xl border p-3">
                    <p className="mb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                      General Info
                    </p>
                    <dl>
                      <DetailRow label="Region" value={pack.region} />
                      <DetailRow label="Default Currency" value={pack.currencyCode} />
                      <DetailRow
                        label="Payroll Frequency"
                        value={frequencyLabel(pack.defaultPayrollFrequency)}
                      />
                      <DetailRow label="Time Zone" value={pack.defaultTimeZoneId} />
                      <DetailRow label="Financial Year" value={pack.defaultFinancialYear} />
                      <DetailRow label="Week Start" value={pack.defaultWeekStart} />
                    </dl>
                  </div>

                  <div className="rounded-xl border p-3">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                        Configuration Readiness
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
                      <span>{pack.readinessMessage}</span>
                    </p>
                    <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-lg bg-muted/40 px-2 py-2">
                        <p className="text-sm font-semibold tabular-nums">
                          {pack.mandatorySectionCount}
                        </p>
                        <p className="text-[11px] text-muted-foreground">Modules</p>
                      </div>
                      <div className="rounded-lg bg-muted/40 px-2 py-2">
                        <p className="text-sm font-semibold tabular-nums">
                          {pack.configuredSectionCount}
                        </p>
                        <p className="text-[11px] text-muted-foreground">Configured</p>
                      </div>
                      <div className="rounded-lg bg-muted/40 px-2 py-2">
                        <p className="text-sm font-semibold tabular-nums">
                          {pack.pendingSectionCount}
                        </p>
                        <p className="text-[11px] text-muted-foreground">Pending</p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border p-3">
                    <p className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                      Recent Activity
                    </p>
                    <ul className="space-y-2">
                      {(pack.activities ?? []).slice(0, 5).map((item) => (
                        <li key={item.id} className="text-sm">
                          <p className="font-medium">{item.summary}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatShortDate(item.createdDate)}
                          </p>
                        </li>
                      ))}
                      {(pack.activities ?? []).length === 0 ? (
                        <li className="text-sm text-muted-foreground">No activity yet.</li>
                      ) : null}
                    </ul>
                  </div>

                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    Templates are development defaults only and do not certify legal compliance for
                    any jurisdiction.
                  </p>
                </TabsContent>

                <TabsContent value="configuration" className="mt-0 space-y-2 p-4">
                  {(pack.configurationSections ?? []).map((section) => (
                    <div
                      key={section.sectionKey}
                      className="flex items-start justify-between gap-3 rounded-xl border px-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Layers3 className="size-3.5 shrink-0 text-primary" />
                          <p className="text-sm font-medium">{section.title}</p>
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {section.summary || section.description}
                        </p>
                      </div>
                      <StatusBadge
                        label={configurationStatusLabel(section.status)}
                        tone={configurationStatusTone(section.status)}
                        className="shrink-0"
                      />
                    </div>
                  ))}
                </TabsContent>

                <TabsContent value="field-schema" className="mt-0 space-y-2 p-4">
                  <CountryPackFieldSchemaEditor
                    packId={pack.id}
                    versionId={pack.currentVersionId}
                    countryCode={pack.countryCode}
                    readOnly={(pack.versions ?? []).some(
                      (v) => v.id === pack.currentVersionId && (v.isImmutable || v.status === 'Published'),
                    )}
                  />
                </TabsContent>

                <TabsContent value="legal-entities" className="mt-0 space-y-3 p-4">
                  <div className="space-y-2 rounded-xl border bg-muted/20 p-3">
                    <Label className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                      Assign Legal Entity
                    </Label>
                    <p className="text-[11px] text-muted-foreground">
                      Dropdown options come from the Legal Entity screen (Active entities matching
                      this pack country and currency).
                    </p>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <Select
                        value={assignLegalEntityId || undefined}
                        onValueChange={setAssignLegalEntityId}
                        disabled={!assignVersionId || assignableEntities.length === 0}
                      >
                        <SelectTrigger className="h-8 flex-1">
                          <SelectValue
                            placeholder={
                              assignableEntities.length === 0
                                ? 'No matching legal entities'
                                : 'Select legal entity'
                            }
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {assignableEntities.map((entity) => (
                            <SelectItem key={entity.id} value={entity.id}>
                              {entity.name} ({entity.code}) · {entity.organizationName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        type="button"
                        size="sm"
                        className="shrink-0"
                        disabled={
                          !assignLegalEntityId || !assignVersionId || assignPack.isPending
                        }
                        onClick={onAssignLegalEntity}
                      >
                        {assignPack.isPending ? 'Assigning…' : 'Assign'}
                      </Button>
                    </div>
                  </div>

                  {(pack.legalEntities ?? []).length === 0 ? (
                    <p className="rounded-xl border border-dashed px-3 py-8 text-center text-sm text-muted-foreground">
                      No legal entities assigned to this country pack yet.
                    </p>
                  ) : (
                    (pack.legalEntities ?? []).map((entity) => (
                      <div
                        key={entity.id}
                        className="rounded-xl border px-3 py-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{entity.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {entity.code} · {entity.organizationName} · {entity.currencyCode}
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

                <TabsContent value="versions" className="mt-0 space-y-2 p-4">
                  {(pack.versions ?? []).map((version) => (
                    <div key={version.id} className="rounded-xl border px-3 py-2.5">
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold">{version.versionLabel}</p>
                        <StatusBadge
                          label={version.status}
                          tone={countryPackStatusTone(version.status)}
                        />
                      </div>
                      <dl className="text-xs text-muted-foreground">
                        <div className="flex justify-between gap-2 py-0.5">
                          <dt>Effective From</dt>
                          <dd>{formatShortDate(version.effectiveFrom)}</dd>
                        </div>
                        <div className="flex justify-between gap-2 py-0.5">
                          <dt>Effective To</dt>
                          <dd>{formatShortDate(version.effectiveTo)}</dd>
                        </div>
                        <div className="flex justify-between gap-2 py-0.5">
                          <dt>Created By</dt>
                          <dd>{version.createdBy ?? '—'}</dd>
                        </div>
                        <div className="flex justify-between gap-2 py-0.5">
                          <dt>Approved By</dt>
                          <dd>{version.approvedBy ?? '—'}</dd>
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
                  <Button type="button" variant="outline" size="sm" onClick={() => onEdit(pack.id)}>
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
                </div>
              </div>
            </Tabs>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
