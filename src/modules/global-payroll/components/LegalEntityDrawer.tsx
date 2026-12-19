import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { useGlobalPayrollLegalEntity } from '../hooks/useGlobalPayroll';
import { countryFlagEmoji, formatShortDate } from '../utils/status';
import { ConfigurationReadiness } from './ConfigurationReadiness';
import { LegalEntityConfigurationList } from './LegalEntityConfigurationList';

interface LegalEntityDrawerProps {
  legalEntityId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (id: string) => void;
}

function DetailRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="grid grid-cols-[140px_1fr] gap-2 border-b border-border/60 py-2 text-sm last:border-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium text-foreground break-words">{value || '—'}</dd>
    </div>
  );
}

export function LegalEntityDrawer({
  legalEntityId,
  open,
  onOpenChange,
  onEdit,
}: LegalEntityDrawerProps) {
  const detail = useGlobalPayrollLegalEntity(open ? legalEntityId : null);
  const entity = detail.data;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full gap-0 p-0 sm:max-w-[440px]"
        overlayClassName="bg-black/40"
      >
        <SheetHeader className="space-y-1 border-b px-4 py-3">
          <SheetTitle className="pr-8 text-base leading-snug">
            {entity?.name ?? 'Legal entity'}
          </SheetTitle>
          <SheetDescription className="text-xs">
            {entity
              ? `${entity.code} · ${countryFlagEmoji(entity.countryCode)} ${entity.countryName} (${entity.currencyCode})`
              : 'Loading configuration…'}
          </SheetDescription>
        </SheetHeader>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {detail.isLoading ? (
            <div className="p-4">
              <LoadingState />
            </div>
          ) : null}

          {detail.isError ? (
            <p className="m-4 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
              Unable to load legal entity details.
            </p>
          ) : null}

          {entity ? (
            <Tabs defaultValue="configuration" className="flex min-h-0 flex-1 flex-col gap-0">
              <div className="border-b px-4 pt-2">
                <TabsList variant="line" className="h-9 w-full justify-start rounded-none bg-transparent p-0">
                  <TabsTrigger value="configuration" className="rounded-none px-3">
                    Configuration
                  </TabsTrigger>
                  <TabsTrigger value="details" className="rounded-none px-3">
                    Details
                  </TabsTrigger>
                </TabsList>
              </div>

              <TabsContent
                value="configuration"
                className="mt-0 min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3"
              >
                <LegalEntityConfigurationList sections={entity.readiness.sections} />
                <ConfigurationReadiness readiness={entity.readiness} />
              </TabsContent>

              <TabsContent
                value="details"
                className="mt-0 min-h-0 flex-1 overflow-y-auto px-4 py-3"
              >
                <dl>
                  <DetailRow label="Legal Entity Code" value={entity.code} />
                  <DetailRow label="Organization" value={entity.organizationName} />
                  <DetailRow
                    label="Country"
                    value={`${countryFlagEmoji(entity.countryCode)} ${entity.countryName}`}
                  />
                  <DetailRow label="State / Province" value={entity.stateProvince} />
                  <DetailRow label="Currency" value={entity.currencyCode} />
                  <DetailRow label="Time Zone" value={entity.timeZoneId} />
                  <DetailRow label="Financial Year" value={entity.financialYear} />
                  <DetailRow label="Payroll Frequency" value={entity.payrollFrequency} />
                  <DetailRow label="Registration Number" value={entity.registrationNumber} />
                  <DetailRow label="Created Date" value={formatShortDate(entity.createdDate)} />
                  <DetailRow label="Last Updated" value={formatShortDate(entity.lastUpdated)} />
                  <DetailRow label="Configuration Status" value={entity.configurationStatus} />
                </dl>
                <div className="pt-3">
                  <Button type="button" variant="outline" className="w-full" onClick={() => onEdit(entity.id)}>
                    Edit legal entity
                  </Button>
                </div>
              </TabsContent>
            </Tabs>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
