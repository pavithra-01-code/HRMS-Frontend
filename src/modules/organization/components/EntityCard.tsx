import { Building2, Landmark, MapPin, TriangleAlert, Users } from 'lucide-react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { TONE_STYLES } from '@/components/common/tones';
import { Button } from '@/components/ui/button';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import { ENTITY_TYPE_META, HOME_COUNTRY } from '../constants/entities.constants';
import type { LegalEntity, WorkLocation } from '../types/entities.types';

interface EntityCardProps {
  entity: LegalEntity;
  locations: WorkLocation[];
  parentName?: string;
  /** PT states with an office but no registration. */
  missingPt: string[];
  selected: boolean;
  onSelect: (entity: LegalEntity) => void;
  onOpenDetails: (entity: LegalEntity) => void;
}

export function EntityCard({
  entity,
  locations,
  parentName,
  missingPt,
  selected,
  onSelect,
  onOpenDetails,
}: EntityCardProps) {
  const format = useFormatters();
  const meta = ENTITY_TYPE_META[entity.type];
  const active = locations.filter((location) => location.status === 'ACTIVE').length;
  const states = new Set(
    locations
      .filter((location) => location.status === 'ACTIVE' && !location.remote)
      .map((location) => location.state),
  ).size;

  return (
    <div
      className={cn(
        'relative flex min-w-0 flex-col rounded-xl border bg-card p-4 shadow-xs transition-colors sm:p-5',
        selected ? 'border-primary ring-2 ring-primary/20' : 'hover:border-primary/40',
      )}
    >
      <button
        type="button"
        className="absolute inset-0 rounded-xl focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
        aria-pressed={selected}
        aria-label={`Show locations of ${entity.name}`}
        onClick={() => onSelect(entity)}
      />
      <div className="flex items-start gap-3">
        <span
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-lg',
            TONE_STYLES[meta.tone].soft,
          )}
        >
          <Building2 className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{entity.name}</p>
          <p className="truncate text-xs text-muted-foreground">
            {parentName ? `Subsidiary of ${parentName}` : 'Parent company'} · {meta.label}
          </p>
        </div>
      </div>

      <p className="mt-3 truncate text-xs text-muted-foreground">
        {meta.registrationLabel}{' '}
        <span className="font-mono text-foreground">{entity.registrationNumber}</span>
      </p>

      <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
        {[
          { icon: Users, label: 'Employees', value: format.number(entity.headcount) },
          { icon: MapPin, label: 'Locations', value: `${active}/${locations.length}` },
          { icon: Landmark, label: 'States', value: String(states) },
        ].map((item) => (
          <div key={item.label} className="rounded-lg bg-muted/60 px-2 py-2">
            <dt className="flex items-center justify-center gap-1 text-[11px] text-muted-foreground">
              <item.icon className="size-3" aria-hidden />
              {item.label}
            </dt>
            <dd className="text-sm font-semibold tabular-nums">{item.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        {missingPt.length > 0 ? (
          <StatusBadge
            tone="warning"
            label={`PT not registered: ${missingPt.join(', ')}`}
            className="max-w-full"
          />
        ) : entity.country === HOME_COUNTRY ? (
          <StatusBadge tone="success" label="Statutory registrations complete" />
        ) : (
          <StatusBadge tone="info" label={`Payroll outside India (${entity.country})`} />
        )}
        <Button
          variant="link"
          size="sm"
          className="relative h-auto px-0"
          onClick={() => onOpenDetails(entity)}
        >
          {missingPt.length > 0 && <TriangleAlert aria-hidden />}
          Statutory details
        </Button>
      </div>
    </div>
  );
}
