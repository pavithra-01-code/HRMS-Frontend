import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { atsApi, type AtsApplicantFilters } from '@/services/hrms/ats';
import {
  DrawerEmpty,
  DrawerLoading,
  DrawerPersonList,
  DrawerScroll,
  DrawerToolbar,
  type DrawerPersonRow,
} from '@/roles/super-admin/home/drawers/DrawerList';
import { DrawerShell } from '@/roles/super-admin/home/drawers/DrawerShell';

import { ATS_BASE } from './AtsShell';

export type AtsReportsDrilldownState = {
  kind: 'source' | 'funnel' | 'timeline';
  focus: string;
  from: string;
  to: string;
  /** Optional subtitle detail (e.g. avg days for timeline). */
  detail?: string;
};

type Props = {
  drawer: AtsReportsDrilldownState | null;
  onClose: () => void;
};

function titleFor(drawer: AtsReportsDrilldownState) {
  if (drawer.kind === 'source') return drawer.focus;
  if (drawer.kind === 'funnel') return `${drawer.focus} · Funnel`;
  return `${drawer.focus} · Timeline`;
}

function funnelStageKey(label: string) {
  return label === 'Joined' ? 'Hired' : label;
}

/** Map timeline bar labels to the current pipeline stage used in Applicant Manager. */
function timelineStageKey(label: string) {
  if (label === 'Offer Release') return 'Offer';
  return label;
}

function descriptionFor(drawer: AtsReportsDrilldownState) {
  const range = `${drawer.from} → ${drawer.to}`;
  if (drawer.kind === 'source') return `Applicants from ${drawer.focus} · ${range}`;
  if (drawer.kind === 'funnel') {
    return `Applicants currently in ${drawer.focus} · ${range}`;
  }
  return drawer.detail
    ? `${drawer.detail} · currently in ${timelineStageKey(drawer.focus)} · ${range}`
    : `Applicants currently in ${timelineStageKey(drawer.focus)} · ${range}`;
}

function filtersFor(drawer: AtsReportsDrilldownState, search: string): AtsApplicantFilters {
  const base: AtsApplicantFilters = {
    search: search.trim() || undefined,
    from: drawer.from,
    to: drawer.to,
    sort: 'applied',
    desc: true,
    page: 1,
    pageSize: 200,
  };
  if (drawer.kind === 'source') return { ...base, source: drawer.focus };
  // Funnel chart bars are cumulative, but the drawer should list only people
  // currently sitting in that stage (not everyone who ever reached it).
  if (drawer.kind === 'funnel') return { ...base, stage: funnelStageKey(drawer.focus) };
  // Timeline bars: only applicants currently in the related stage.
  return { ...base, stage: timelineStageKey(drawer.focus) };
}

function footerHrefFor(drawer: AtsReportsDrilldownState) {
  const params = new URLSearchParams();
  params.set('tab', 'applicants');
  if (drawer.kind === 'source') params.set('source', drawer.focus);
  if (drawer.kind === 'funnel') params.set('stage', funnelStageKey(drawer.focus));
  if (drawer.kind === 'timeline') params.set('stage', timelineStageKey(drawer.focus));
  return `${ATS_BASE}/applicants?${params.toString()}`;
}

export function AtsReportsDrilldownDrawer({ drawer, onClose }: Props) {
  const [search, setSearch] = useState('');
  const filters = useMemo(
    () => (drawer ? filtersFor(drawer, search) : null),
    [drawer, search],
  );

  const query = useQuery({
    queryKey: ['ats', 'applicants', 'drilldown', filters],
    queryFn: () => atsApi.applicants(filters!),
    enabled: Boolean(drawer && filters),
  });

  if (!drawer) return null;

  const items = query.data?.items ?? [];
  const rows: DrawerPersonRow[] = items.map((item) => ({
    id: item.applicationId,
    name: item.name,
    meta: [item.jobCode, item.title, item.source, item.appliedOn?.slice(0, 10)]
      .filter(Boolean)
      .join(' · '),
    badge: item.stage,
    badgeClassName: 'bg-primary/10 text-primary',
  }));

  return (
    <DrawerShell
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={titleFor(drawer)}
      description={descriptionFor(drawer)}
      count={query.data?.total ?? items.length}
      footerHref={footerHrefFor(drawer)}
      footerLabel="Open Applicant Manager"
    >
      <DrawerToolbar onSearch={setSearch} placeholder="Search applicants…" />
      <DrawerScroll>
        {query.isLoading ? (
          <DrawerLoading />
        ) : query.isError ? (
          <DrawerEmpty title="Could not load applicants" hint={getErrorMessage(query.error)} />
        ) : (
          <DrawerPersonList
            rows={rows}
            emptyTitle="No applicants in this slice"
            emptyHint="Try another source or stage, or widen the date range."
          />
        )}
      </DrawerScroll>
    </DrawerShell>
  );
}
