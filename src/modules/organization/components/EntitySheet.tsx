import { MapPin, Pencil, TriangleAlert } from 'lucide-react';

import { DetailList } from '@/components/common/DetailList';
import { SheetSection, SideSheet } from '@/components/common/SideSheet';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { usePermission } from '@/hooks/auth/usePermission';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { PERMISSIONS } from '@/permissions/permissions';

import {
  ENTITY_TYPE_META,
  HOME_COUNTRY,
  LOCATION_STATUS_META,
} from '../constants/entities.constants';
import type { LegalEntity, StateRegistration, WorkLocation } from '../types/entities.types';
import { gstinStateCode } from '../utils/statutoryIds';

interface EntitySheetProps {
  entity: LegalEntity | null;
  parentName?: string;
  locations: WorkLocation[];
  missingPt: string[];
  onOpenChange: (open: boolean) => void;
  onEdit: (entity: LegalEntity) => void;
}

function RegistrationList({
  registrations,
  missing = [],
  emptyLabel,
}: {
  registrations: StateRegistration[];
  missing?: string[];
  emptyLabel: string;
}) {
  if (registrations.length === 0 && missing.length === 0) {
    return <p className="text-[13px] text-muted-foreground">{emptyLabel}</p>;
  }
  return (
    <ul className="divide-y rounded-xl border">
      {registrations.map((registration) => (
        <li
          key={registration.state}
          className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-[13px]"
        >
          <span className="font-medium">{registration.state}</span>
          <span className="font-mono text-xs">{registration.number}</span>
        </li>
      ))}
      {missing.map((state) => (
        <li
          key={state}
          className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-[13px]"
        >
          <span className="font-medium">{state}</span>
          <StatusBadge tone="warning" label="Registration missing" />
        </li>
      ))}
    </ul>
  );
}

export function EntitySheet({
  entity,
  parentName,
  locations,
  missingPt,
  onOpenChange,
  onEdit,
}: EntitySheetProps) {
  const format = useFormatters();
  const { can } = usePermission();
  const meta = entity ? ENTITY_TYPE_META[entity.type] : undefined;
  const domestic = entity?.country === HOME_COUNTRY;

  return (
    <SideSheet
      open={entity !== null}
      onOpenChange={onOpenChange}
      width="lg"
      title={entity?.name}
      description={entity && meta && `${meta.registrationLabel} ${entity.registrationNumber}`}
      header={
        entity &&
        meta && (
          <div className="flex flex-wrap gap-1.5">
            <StatusBadge tone={meta.tone} label={meta.label} dot={false} />
            <StatusBadge
              tone="neutral"
              label={parentName ? `Subsidiary of ${parentName}` : 'Parent company'}
              dot={false}
            />
          </div>
        )
      }
      footer={
        entity &&
        can(PERMISSIONS.ORGANIZATION.MANAGE) && (
          <Button onClick={() => onEdit(entity)}>
            <Pencil aria-hidden />
            Edit entity
          </Button>
        )
      }
    >
      {entity && (
        <>
          {missingPt.length > 0 && (
            <div
              role="status"
              className="flex gap-3 rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-[13px]"
            >
              <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
              <p>
                Offices in <span className="font-semibold">{missingPt.join(', ')}</span> have no
                professional tax registration on file. PT cannot be deducted there until it is
                added.
              </p>
            </div>
          )}

          <DetailList
            items={[
              { label: 'Employees', value: format.number(entity.headcount) },
              { label: 'Incorporated on', value: format.date(entity.incorporatedOn) },
              ...(domestic
                ? [
                    { label: 'PAN', value: <span className="font-mono">{entity.pan}</span> },
                    { label: 'TAN', value: <span className="font-mono">{entity.tan}</span> },
                    {
                      label: 'GSTIN',
                      value: (
                        <span className="font-mono">
                          {entity.gstin}
                          {entity.gstin && gstinStateCode(entity.gstin) && (
                            <span className="ml-1.5 font-sans text-xs text-muted-foreground">
                              state {gstinStateCode(entity.gstin)}
                            </span>
                          )}
                        </span>
                      ),
                    },
                  ]
                : [{ label: 'Country', value: entity.country }]),
            ]}
          />

          <SheetSection title="Registered address">
            <p className="text-[13px] leading-relaxed">{entity.registeredAddress}</p>
          </SheetSection>

          {domestic && (
            <>
              <SheetSection title="Social security">
                <DetailList
                  items={[
                    {
                      label: 'PF establishment code',
                      value: <span className="font-mono">{entity.pfCode}</span>,
                    },
                    {
                      label: 'ESIC employer code',
                      value: <span className="font-mono">{entity.esicCode}</span>,
                    },
                  ]}
                />
              </SheetSection>
              <SheetSection title="Professional tax">
                <RegistrationList
                  registrations={entity.ptRegistrations}
                  missing={missingPt}
                  emptyLabel="No PT registrations."
                />
              </SheetSection>
              <SheetSection title="Labour welfare fund">
                <RegistrationList
                  registrations={entity.lwfRegistrations}
                  emptyLabel="No LWF registrations."
                />
              </SheetSection>
            </>
          )}

          <SheetSection title={`Locations (${locations.length})`}>
            <ul className="divide-y rounded-xl border">
              {locations.map((location) => (
                <li key={location.id} className="flex items-center gap-3 px-4 py-2.5">
                  <MapPin className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium">{location.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {location.city}, {location.state} · {format.number(location.headcount)} people
                    </p>
                  </div>
                  <StatusBadge
                    tone={LOCATION_STATUS_META[location.status].tone}
                    label={LOCATION_STATUS_META[location.status].label}
                  />
                </li>
              ))}
            </ul>
          </SheetSection>
        </>
      )}
    </SideSheet>
  );
}
