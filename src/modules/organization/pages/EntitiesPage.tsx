import { Building2, Download, Landmark, MapPin, Plus, Users } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';

import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { StatGrid } from '@/components/common/StatGrid';
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { Button } from '@/components/ui/button';
import { usePermission } from '@/hooks/auth/usePermission';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { PERMISSIONS } from '@/permissions/permissions';
import { exportCsv } from '@/utils/export/exportCsv';

import { EntityCard } from '../components/EntityCard';
import { EntityDialog } from '../components/EntityDialog';
import { EntitySheet } from '../components/EntitySheet';
import { LocationDialog } from '../components/LocationDialog';
import { LocationsTable } from '../components/LocationsTable';
import {
  HOME_COUNTRY,
  LOCATION_STATUS_META,
  WORK_WEEK_LABELS,
} from '../constants/entities.constants';
import { ORGANIZATION_ROUTES } from '../constants/organization.constants';
import { useEntitiesOverview, useToggleLocationStatus } from '../hooks/useEntities';
import type { LegalEntity, WorkLocation } from '../types/entities.types';
import {
  locationsOf,
  missingPtRegistrations,
  ptApplicableStates,
  statesWithPresence,
  totalHeadcount,
} from '../utils/entityStats';

/** SA-2: the legal entities on the platform, their statutory registrations and their locations. */
export default function EntitiesPage() {
  const title = useNavItemLabel(ORGANIZATION_ROUTES.entities, 'Entities & Locations');
  usePageTitle(title);

  const format = useFormatters();
  const { can } = usePermission();
  const canManage = can(PERMISSIONS.ORGANIZATION.MANAGE);
  const overview = useEntitiesOverview();
  const toggleStatus = useToggleLocationStatus();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [editingEntity, setEditingEntity] = useState<LegalEntity | null>(null);
  const [locationDialog, setLocationDialog] = useState<{ location: WorkLocation | null } | null>(
    null,
  );
  const [toggling, setToggling] = useState<WorkLocation | null>(null);

  const entities = useMemo(() => overview.data?.entities ?? [], [overview.data]);
  const locations = useMemo(() => overview.data?.locations ?? [], [overview.data]);
  const selected = entities.find((entity) => entity.id === selectedId) ?? entities[0] ?? null;
  const details = entities.find((entity) => entity.id === detailsId) ?? null;
  const nameOf = (id?: string) => entities.find((entity) => entity.id === id)?.shortName;

  const states = statesWithPresence(locations, entities);
  const ptStates = ptApplicableStates(states);
  const activeLocations = locations.filter((location) => location.status === 'ACTIVE');
  const remote = activeLocations.filter((location) => location.remote).length;
  const subsidiaries = entities.filter((entity) => entity.parentId).length;
  const overseas = entities
    .filter((entity) => entity.country !== HOME_COUNTRY)
    .reduce((total, entity) => total + entity.headcount, 0);

  const domesticOptions = useMemo(
    () =>
      entities
        .filter((entity) => entity.country === HOME_COUNTRY)
        .map((entity) => ({ value: entity.id, label: entity.name })),
    [entities],
  );
  const takenCodes = useMemo(() => locations.map((location) => location.code), [locations]);

  const onEdit = useCallback((location: WorkLocation) => setLocationDialog({ location }), []);
  const onToggleStatus = useCallback((location: WorkLocation) => setToggling(location), []);

  const exportLocations = () =>
    exportCsv('locations.csv', locations, [
      { header: 'Entity', value: (l) => nameOf(l.entityId) ?? '' },
      { header: 'Location', value: (l) => l.name },
      { header: 'Code', value: (l) => l.code },
      { header: 'City', value: (l) => l.city },
      { header: 'State', value: (l) => l.state },
      { header: 'Pincode', value: (l) => l.pincode },
      { header: 'Timezone', value: (l) => l.timezone },
      { header: 'Geo-fence (m)', value: (l) => (l.remote ? '' : l.geofenceRadius) },
      { header: 'Work week', value: (l) => WORK_WEEK_LABELS[l.workWeek] },
      { header: 'Holiday calendar', value: (l) => l.holidayCalendar },
      { header: 'Headcount', value: (l) => l.headcount },
      { header: 'Status', value: (l) => LOCATION_STATUS_META[l.status].label },
    ]);

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Legal entities with their statutory registrations, and the offices people work from."
        actions={
          <>
            {locations.length > 0 && (
              <Button variant="outline" onClick={exportLocations}>
                <Download aria-hidden />
                Export
              </Button>
            )}
            {canManage && (
              <Button onClick={() => setLocationDialog({ location: null })}>
                <Plus aria-hidden />
                Add location
              </Button>
            )}
          </>
        }
      />

      <StatGrid>
        <KpiCard
          label="Legal entities"
          value={String(entities.length)}
          icon={Building2}
          tone="primary"
          footnote={`${entities.length - subsidiaries} parent · ${subsidiaries} ${subsidiaries === 1 ? 'subsidiary' : 'subsidiaries'}`}
        />
        <KpiCard
          label="Active locations"
          value={String(activeLocations.length)}
          suffix={`/ ${locations.length}`}
          icon={MapPin}
          tone="info"
          footnote={`${remote} remote · ${locations.length - activeLocations.length} inactive`}
        />
        <KpiCard
          label="States with presence"
          value={String(states.length)}
          icon={Landmark}
          tone="violet"
          footnote={
            ptStates.length ? `PT applies in ${ptStates.join(', ')}` : 'No professional tax states'
          }
        />
        <KpiCard
          label="Employees covered"
          value={format.number(totalHeadcount(entities))}
          icon={Users}
          tone="success"
          footnote={
            overseas ? `${format.number(overseas)} on overseas payroll` : 'All on Indian payroll'
          }
        />
      </StatGrid>

      <QueryState query={overview} loading={<LoadingState rows={6} />}>
        {() => (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {entities.map((entity) => (
                <EntityCard
                  key={entity.id}
                  entity={entity}
                  locations={locationsOf(entity.id, locations)}
                  parentName={nameOf(entity.parentId)}
                  missingPt={missingPtRegistrations(entity, locations)}
                  selected={entity.id === selected?.id}
                  onSelect={(item) => setSelectedId(item.id)}
                  onOpenDetails={(item) => setDetailsId(item.id)}
                />
              ))}
            </div>

            {selected && (
              <section className="space-y-3" aria-label={`Locations of ${selected.name}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-base font-semibold">Locations · {selected.shortName}</h2>
                  <p className="text-xs text-muted-foreground">
                    {selected.country === HOME_COUNTRY
                      ? 'Deactivating a location hides it from new hires and attendance.'
                      : 'Overseas locations are maintained by the subsidiary’s payroll partner.'}
                  </p>
                </div>
                <LocationsTable
                  key={selected.id}
                  locations={locationsOf(selected.id, locations)}
                  editable={selected.country === HOME_COUNTRY}
                  onEdit={onEdit}
                  onToggleStatus={onToggleStatus}
                />
              </section>
            )}
          </div>
        )}
      </QueryState>

      <LocationDialog
        open={locationDialog !== null}
        onOpenChange={(open) => !open && setLocationDialog(null)}
        location={locationDialog?.location ?? null}
        entities={domesticOptions}
        defaultEntityId={
          selected?.country === HOME_COUNTRY ? selected.id : domesticOptions[0]?.value
        }
        takenCodes={takenCodes}
      />
      <EntitySheet
        entity={details}
        parentName={nameOf(details?.parentId)}
        locations={details ? locationsOf(details.id, locations) : []}
        missingPt={details ? missingPtRegistrations(details, locations) : []}
        onOpenChange={(open) => !open && setDetailsId(null)}
        onEdit={setEditingEntity}
      />
      <EntityDialog
        entity={editingEntity}
        onOpenChange={(open) => !open && setEditingEntity(null)}
      />
      <ConfirmDialog
        open={toggling !== null}
        onOpenChange={(open) => !open && setToggling(null)}
        title={
          toggling?.status === 'ACTIVE'
            ? `Deactivate ${toggling.name}?`
            : `Reactivate ${toggling?.name ?? 'location'}?`
        }
        description={
          toggling?.status === 'ACTIVE'
            ? toggling.headcount > 0
              ? `${toggling.headcount} people still work from here. Move them to another location before deactivating it.`
              : 'It stops appearing for new hires, attendance check-ins and holiday calendars. You can reactivate it later.'
            : 'It becomes available again for new hires and attendance check-ins.'
        }
        confirmLabel={toggling?.status === 'ACTIVE' ? 'Deactivate' : 'Reactivate'}
        destructive={toggling?.status === 'ACTIVE'}
        onConfirm={() => toggling && toggleStatus.mutateAsync(toggling)}
      />
    </PageTransition>
  );
}
