import { History, Pencil, Power, Sigma } from 'lucide-react';
import { useState } from 'react';

import { LoadingState } from '@/components/feedback/LoadingState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getErrorMessage } from '@/services/api/apiErrorHandler';

import {
  useActivateComponent,
  useCreateComponentVersion,
  useDeactivateComponent,
  useGlobalPayrollComponent,
} from '../hooks/useGlobalPayroll';
import { STATUTORY_OWNED_COMPONENT_CODES } from '../utils/formulaAst';
import {
  countryFlagEmoji,
  formatShortDate,
  templateStatusTone,
} from '../utils/status';

interface ComponentDrawerProps {
  componentId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (id: string) => void;
  onEditFormula?: (componentCode: string) => void;
  initialTab?: string;
}

function DetailRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="grid grid-cols-[150px_1fr] gap-2 border-b border-border/60 py-2 text-sm last:border-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium break-words text-foreground">{value || '—'}</dd>
    </div>
  );
}

export function ComponentDrawer({
  componentId,
  open,
  onOpenChange,
  onEdit,
  onEditFormula,
  initialTab = 'overview',
}: ComponentDrawerProps) {
  const detail = useGlobalPayrollComponent(open ? componentId : null);
  const activate = useActivateComponent();
  const deactivate = useDeactivateComponent();
  const createVersion = useCreateComponentVersion();
  const [actionError, setActionError] = useState<string | null>(null);

  const component = detail.data;
  const version = component?.currentVersion;
  const statutoryOwned = Boolean(
    component && STATUTORY_OWNED_COMPONENT_CODES.has(component.code.toUpperCase()),
  );
  const formulaActionLabel = statutoryOwned
    ? version?.formulaReference
      ? 'Open statutory formula'
      : 'Create statutory formula'
    : version?.formulaReference
      ? 'Edit formula'
      : 'Create formula';

  async function onToggleActive() {
    if (!component) return;
    setActionError(null);
    try {
      if (component.status.toLowerCase() === 'active') {
        await deactivate.mutateAsync(component.id);
      } else {
        await activate.mutateAsync(component.id);
      }
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  }

  async function onNewVersion() {
    if (!component) return;
    setActionError(null);
    try {
      await createVersion.mutateAsync({
        id: component.id,
        payload: {
          sourceVersionId: component.currentVersionId,
        },
      });
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-xl">
        <SheetHeader className="border-b px-4 py-3 text-left">
          <SheetTitle className="pr-8">{component?.name ?? 'Component'}</SheetTitle>
          <SheetDescription>
            {component
              ? `${component.code} · ${component.category} · ${component.currentVersionLabel}`
              : 'Loading component details…'}
          </SheetDescription>
        </SheetHeader>

        {detail.isLoading ? (
          <LoadingState label="Loading component…" />
        ) : detail.isError ? (
          <p className="m-4 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
            {getErrorMessage(detail.error)}
          </p>
        ) : !component ? (
          <p className="p-4 text-sm text-muted-foreground">Component not found.</p>
        ) : (
          <Tabs defaultValue={initialTab} key={`${component.id}-${initialTab}`} className="flex min-h-0 flex-1 flex-col">
            <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2">
              <StatusBadge label={component.status} tone={templateStatusTone(component.status)} />
              <div className="ml-auto flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => onEdit(component.id)}>
                  <Pencil className="mr-1.5 h-3.5 w-3.5" />
                  Edit
                </Button>
                {onEditFormula ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onEditFormula(component.code)}
                  >
                    <Sigma className="mr-1.5 h-3.5 w-3.5" />
                    {formulaActionLabel}
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={activate.isPending || deactivate.isPending}
                  onClick={() => void onToggleActive()}
                >
                  <Power className="mr-1.5 h-3.5 w-3.5" />
                  {component.status.toLowerCase() === 'active' ? 'Deactivate' : 'Activate'}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={createVersion.isPending}
                  onClick={() => void onNewVersion()}
                >
                  <History className="mr-1.5 h-3.5 w-3.5" />
                  New version
                </Button>
              </div>
            </div>

            {actionError ? (
              <p className="mx-4 mt-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
                {actionError}
              </p>
            ) : null}

            <TabsList className="mx-4 mt-2 h-auto w-auto justify-start rounded-none border-b bg-transparent p-0">
              <TabsTrigger value="overview" className="rounded-none px-3 text-xs">
                Details
              </TabsTrigger>
              <TabsTrigger value="versions" className="rounded-none px-3 text-xs">
                Versions
              </TabsTrigger>
              <TabsTrigger value="activity" className="rounded-none px-3 text-xs">
                Activity
              </TabsTrigger>
            </TabsList>

            <div className="min-h-0 flex-1 overflow-y-auto">
              <TabsContent value="overview" className="mt-0 space-y-3 p-4">
                <dl>
                  <DetailRow label="Code" value={component.code} />
                  <DetailRow label="Category" value={component.category} />
                  <DetailRow label="Version" value={component.currentVersionLabel} />
                  <DetailRow label="Calculation" value={version?.calculationType} />
                  <DetailRow
                    label="Formula"
                    value={
                      statutoryOwned
                        ? version?.formulaReference
                          ? `${version.formulaReference} (via Statutory Rules)`
                          : 'Owned by Statutory Rules — create formula on the statutory rule'
                        : version?.formulaReference || 'Not set — create in Formula Builder'
                    }
                  />
                  <DetailRow label="Base" value={version?.calculationBase} />
                  <DetailRow label="Taxability" value={version?.taxability} />
                  <DetailRow label="Pensionability" value={version?.pensionability} />
                  <DetailRow label="Proration" value={version?.prorationRule} />
                  <DetailRow label="Rounding" value={version?.roundingRule} />
                  <DetailRow
                    label="Effective"
                    value={
                      version?.effectiveFrom
                        ? `${formatShortDate(version.effectiveFrom)} – ${formatShortDate(version.effectiveTo)}`
                        : null
                    }
                  />
                  <DetailRow
                    label="Countries"
                    value={
                      (version?.countryCodes?.length ?? 0) > 0
                        ? version!.countryCodes
                            .map((code) => `${countryFlagEmoji(code)} ${code}`)
                            .join(' · ')
                        : 'All countries'
                    }
                  />
                  <DetailRow label="Description" value={component.description} />
                </dl>
              </TabsContent>

              <TabsContent value="versions" className="mt-0 p-4">
                <ul className="divide-y rounded-lg border">
                  {(component.versions ?? []).length === 0 ? (
                    <li className="px-3 py-6 text-center text-sm text-muted-foreground">
                      No versions yet.
                    </li>
                  ) : (
                    component.versions.map((row) => (
                      <li key={row.id} className="flex items-start justify-between gap-3 px-3 py-2.5">
                        <div>
                          <p className="text-sm font-medium">
                            {row.versionLabel}
                            {row.id === component.currentVersionId ? (
                              <span className="ml-2 text-xs text-emerald-600">current</span>
                            ) : null}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {row.calculationType || '—'} · {formatShortDate(row.createdDate)}
                            {row.isImmutable ? ' · immutable' : ''}
                          </p>
                        </div>
                        <StatusBadge label={row.status} tone={templateStatusTone(row.status)} />
                      </li>
                    ))
                  )}
                </ul>
              </TabsContent>

              <TabsContent value="activity" className="mt-0 p-4">
                <ul className="divide-y rounded-lg border">
                  {(component.activities ?? []).length === 0 ? (
                    <li className="px-3 py-6 text-center text-sm text-muted-foreground">
                      No activity recorded.
                    </li>
                  ) : (
                    component.activities.map((row) => (
                      <li key={row.id} className="px-3 py-2.5">
                        <p className="text-sm font-medium">{row.action}</p>
                        <p className="text-xs text-muted-foreground">{row.summary}</p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {formatShortDate(row.createdDate)}
                        </p>
                      </li>
                    ))
                  )}
                </ul>
              </TabsContent>
            </div>
          </Tabs>
        )}
      </SheetContent>
    </Sheet>
  );
}
