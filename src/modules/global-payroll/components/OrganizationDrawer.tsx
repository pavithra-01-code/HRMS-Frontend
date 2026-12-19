import { Building2, CheckCircle2, Clock3 } from 'lucide-react';

import { LoadingState } from '@/components/feedback/LoadingState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/utils/cn';

import { useGlobalPayrollOrganization } from '../hooks/useGlobalPayroll';
import {
  configurationStatusLabel,
  configurationStatusTone,
  countryFlagEmoji,
  formatShortDate,
} from '../utils/status';

interface OrganizationDrawerProps {
  organizationId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (id: string) => void;
  onOpenLegalEntity: (legalEntityId: string) => void;
}

function DetailRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="grid grid-cols-[140px_1fr] gap-2 border-b border-border/60 py-2 text-sm last:border-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium break-words text-foreground">{value || '—'}</dd>
    </div>
  );
}

export function OrganizationDrawer({
  organizationId,
  open,
  onOpenChange,
  onEdit,
  onOpenLegalEntity,
}: OrganizationDrawerProps) {
  const detail = useGlobalPayrollOrganization(open ? organizationId : null);
  const org = detail.data;
  const percent = Math.max(0, Math.min(100, org?.percentComplete ?? 0));

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full gap-0 p-0 sm:max-w-[440px]"
        overlayClassName="bg-black/40"
      >
        <SheetHeader className="space-y-2 border-b px-4 py-3">
          <div className="flex items-start gap-2.5 pr-6">
            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
              <Building2 className="size-4" />
            </span>
            <div className="min-w-0">
              <SheetTitle className="text-base leading-snug">
                {org?.name ?? 'Organization'}
              </SheetTitle>
              <SheetDescription className="text-xs">
                {org
                  ? `${org.code} · ${org.legalEntityCount} Legal Entities · ${org.countriesCovered} Countries`
                  : 'Loading organization…'}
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
              Unable to load organization details.
            </p>
          ) : null}

          {org ? (
            <Tabs defaultValue="overview" className="flex min-h-0 flex-1 flex-col gap-0">
              <div className="border-b px-4 pt-2">
                <TabsList
                  variant="line"
                  className="h-9 w-full justify-start rounded-none bg-transparent p-0"
                >
                  <TabsTrigger value="overview" className="rounded-none px-3">
                    Overview
                  </TabsTrigger>
                  <TabsTrigger value="legal-entities" className="rounded-none px-3">
                    Legal Entities
                  </TabsTrigger>
                  <TabsTrigger value="countries" className="rounded-none px-3">
                    Countries
                  </TabsTrigger>
                  <TabsTrigger value="activity" className="rounded-none px-3">
                    Activity
                  </TabsTrigger>
                </TabsList>
              </div>

              <TabsContent
                value="overview"
                className="mt-0 min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3"
              >
                <dl>
                  <DetailRow label="Organization Code" value={org.code} />
                  <DetailRow label="Organization Name" value={org.name} />
                  <DetailRow label="Organization Type" value={org.organizationType} />
                  <DetailRow label="Tenant" value={org.tenantName} />
                  <DetailRow label="Primary Contact" value={org.primaryContact} />
                  <DetailRow label="Contact Email" value={org.contactEmail} />
                  <DetailRow label="Contact Phone" value={org.contactPhone} />
                  <DetailRow label="Status" value={org.status} />
                  <DetailRow label="Default Currency" value={org.defaultCurrencyCode} />
                  <DetailRow label="Default Time Zone" value={org.defaultTimeZoneId} />
                  <DetailRow label="Created Date" value={formatShortDate(org.createdDate)} />
                  <DetailRow label="Last Updated" value={formatShortDate(org.lastUpdated)} />
                </dl>

                <div className="grid grid-cols-3 gap-2">
                  <MiniStat label="Legal Entities" value={String(org.legalEntityCount)} />
                  <MiniStat label="Countries" value={String(org.countriesCovered)} />
                  <MiniStat
                    label="Default Currency"
                    value={org.defaultCurrencyCode || '—'}
                  />
                </div>

                <div className="space-y-2 rounded-xl border bg-card p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold">Configuration Readiness</p>
                    <StatusBadge
                      label={`${percent}%`}
                      tone={percent >= 100 ? 'success' : percent > 0 ? 'warning' : 'neutral'}
                      dot={false}
                    />
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all',
                        percent >= 100
                          ? 'bg-emerald-500'
                          : percent > 0
                            ? 'bg-amber-500'
                            : 'bg-muted-foreground/40',
                      )}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs">
                    <span className="inline-flex items-center gap-1 text-emerald-600">
                      <CheckCircle2 className="size-3.5" />
                      {org.configuredSectionCount} Configured
                    </span>
                    <span className="inline-flex items-center gap-1 text-amber-600">
                      <Clock3 className="size-3.5" />
                      {org.pendingSectionCount} Pending
                    </span>
                  </div>
                  <p className="rounded-lg bg-emerald-500/10 px-2.5 py-2 text-xs text-emerald-700 dark:text-emerald-300">
                    {org.readinessMessage}
                  </p>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => onEdit(org.id)}
                >
                  Edit organization
                </Button>
              </TabsContent>

              <TabsContent
                value="legal-entities"
                className="mt-0 min-h-0 flex-1 space-y-2 overflow-y-auto px-4 py-3"
              >
                {org.legalEntities.length === 0 ? (
                  <p className="rounded-lg border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
                    No legal entities linked yet.
                  </p>
                ) : (
                  org.legalEntities.map((entity) => (
                    <button
                      key={entity.id}
                      type="button"
                      className="flex w-full items-center gap-2 rounded-xl border bg-card px-3 py-2.5 text-left hover:border-primary/30 hover:bg-primary/5"
                      onClick={() => onOpenLegalEntity(entity.id)}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{entity.name}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {countryFlagEmoji(entity.countryCode)} {entity.countryName} ·{' '}
                          {entity.currencyCode}
                        </span>
                      </span>
                      <StatusBadge
                        label={configurationStatusLabel(entity.configurationStatus)}
                        tone={configurationStatusTone(entity.configurationStatus)}
                      />
                    </button>
                  ))
                )}
              </TabsContent>

              <TabsContent
                value="countries"
                className="mt-0 min-h-0 flex-1 space-y-2 overflow-y-auto px-4 py-3"
              >
                {org.countries.length === 0 ? (
                  <p className="rounded-lg border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
                    No operating countries yet.
                  </p>
                ) : (
                  org.countries.map((country) => (
                    <div
                      key={country.countryCode}
                      className="flex items-center gap-2 rounded-xl border px-3 py-2.5"
                    >
                      <span className="text-lg">{countryFlagEmoji(country.countryCode)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium">{country.countryName}</span>
                        <span className="block text-xs text-muted-foreground">
                          {country.legalEntityCount} legal entit
                          {country.legalEntityCount === 1 ? 'y' : 'ies'} ·{' '}
                          {country.currencies.join(', ')}
                        </span>
                      </span>
                    </div>
                  ))
                )}
              </TabsContent>

              <TabsContent
                value="activity"
                className="mt-0 min-h-0 flex-1 space-y-2 overflow-y-auto px-4 py-3"
              >
                {org.activities.length === 0 ? (
                  <p className="rounded-lg border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
                    No activity recorded yet.
                  </p>
                ) : (
                  org.activities.map((item) => (
                    <div key={item.id} className="rounded-xl border px-3 py-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <StatusBadge label={item.action} tone="primary" />
                        <span className="text-[11px] text-muted-foreground">
                          {formatShortDate(item.createdDate)}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm text-foreground">{item.summary}</p>
                    </div>
                  ))
                )}
              </TabsContent>
            </Tabs>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border bg-muted/30 px-2.5 py-2 text-center">
      <p className="text-sm font-semibold text-foreground">{value}</p>
      <p className="text-[10px] text-muted-foreground">{label}</p>
    </div>
  );
}
