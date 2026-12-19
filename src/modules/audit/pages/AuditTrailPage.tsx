import { Activity, Download, Loader2, ScrollText, ShieldAlert, Users } from 'lucide-react';
import { useCallback, useState } from 'react';

import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchInput } from '@/components/common/SearchInput';
import { StatGrid } from '@/components/common/StatGrid';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { useDataTable } from '@/components/tables/useDataTable';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useListParams } from '@/hooks/api/useListParams';
import { usePermission } from '@/hooks/auth/usePermission';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { PERMISSIONS } from '@/permissions/permissions';
import { exportCsv } from '@/utils/export/exportCsv';

import { AuditActivityCard } from '../components/AuditActivityCard';
import { AuditEventSheet } from '../components/AuditEventSheet';
import { AuditEventsTable } from '../components/AuditEventsTable';
import { AuditFilterBar } from '../components/AuditFilterBar';
import { ModuleBreakdownCard } from '../components/ModuleBreakdownCard';
import { ReviewEventDialog } from '../components/ReviewEventDialog';
import {
  AUDIT_ACTION_META,
  AUDIT_ACTIONS,
  AUDIT_FILTER_KEYS,
  AUDIT_MODULE_LABELS,
  AUDIT_MODULES,
  AUDIT_ROUTES,
  AUDIT_SEVERITIES,
  AUDIT_SEVERITY_META,
  AUDIT_TABLE_KEY,
  DATE_PRESET_META,
  DATE_PRESETS,
  DEFAULT_DATE_PRESET,
  type DatePreset,
} from '../constants/audit.constants';
import { useAuditActors, useAuditEvents, useAuditSummary, useExportAudit } from '../hooks/useAudit';
import type {
  AuditEvent,
  AuditFilters,
  AuditListParams,
  AuditSummaryParams,
} from '../types/audit.types';
import { oneOf, rangeForPreset } from '../utils/auditTrail';

/** SA-7: every change, sign-in and export across modules, with field-level diffs. */
export default function AuditTrailPage() {
  const title = useNavItemLabel(AUDIT_ROUTES.home, 'Audit Trail Explorer');
  usePageTitle(title);

  const format = useFormatters();
  const { can } = usePermission();
  const canReview = can(PERMISSIONS.AUDIT.VIEW);
  const list = useListParams({ filterKeys: AUDIT_FILTER_KEYS });
  const [preset, setPreset] = useState<DatePreset>(DEFAULT_DATE_PRESET);
  const [searchResetKey, setSearchResetKey] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState<AuditEvent | null>(null);

  const filters: AuditFilters = {
    module: oneOf(AUDIT_MODULES, list.filters.module),
    action: oneOf(AUDIT_ACTIONS, list.filters.action),
    severity: oneOf(AUDIT_SEVERITIES, list.filters.severity),
    actorId: list.filters.actorId,
    ...rangeForPreset(preset),
  };
  const summaryParams: AuditSummaryParams = { ...filters, search: list.params.search };
  const params: AuditListParams = { ...list.params, ...filters };

  const events = useAuditEvents(params);
  const summary = useAuditSummary(summaryParams);
  const actors = useAuditActors();
  const exportAudit = useExportAudit();
  const tableState = useDataTable(AUDIT_TABLE_KEY, list, events.data?.totalPages ?? 1);

  const selected = events.data?.items.find((event) => event.id === selectedId) ?? null;
  const stats = summary.data;
  const periodLabel = preset === 'TODAY' ? 'today' : `in ${DATE_PRESET_META[preset].label}`;

  const onOpen = useCallback((event: AuditEvent) => setSelectedId(event.id), []);

  const changePreset = (next: DatePreset) => {
    setPreset(next);
    list.setPage(1);
  };

  const download = (items: AuditEvent[]) =>
    exportCsv(`audit-trail-${filters.from}-to-${filters.to}.csv`, items, [
      { header: 'Timestamp', value: (e) => e.timestamp },
      { header: 'Actor', value: (e) => e.actor.name },
      { header: 'Actor role', value: (e) => e.actor.role },
      { header: 'Module', value: (e) => AUDIT_MODULE_LABELS[e.module] },
      { header: 'Action', value: (e) => AUDIT_ACTION_META[e.action].label },
      { header: 'Severity', value: (e) => AUDIT_SEVERITY_META[e.severity].label },
      { header: 'Event', value: (e) => e.summary },
      { header: 'Entity type', value: (e) => e.entityType },
      { header: 'Entity', value: (e) => e.entityLabel },
      { header: 'IP address', value: (e) => e.ipAddress },
      { header: 'Location', value: (e) => e.location },
      { header: 'Device', value: (e) => e.device },
      { header: 'Request ID', value: (e) => e.requestId },
      {
        header: 'Changes',
        value: (e) =>
          e.changes
            .map((c) => `${c.field}: ${c.before ?? 'empty'} → ${c.after ?? 'empty'}`)
            .join('; '),
      },
      { header: 'Reviewed by', value: (e) => e.review?.by },
    ]);

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Who did what, when and from where. Entries are append-only and kept for 8 years."
        actions={
          <>
            <Tabs value={preset} onValueChange={(value) => changePreset(value as DatePreset)}>
              <TabsList aria-label="Period">
                {DATE_PRESETS.map((item) => (
                  <TabsTrigger key={item} value={item}>
                    {DATE_PRESET_META[item].label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
            <Button
              variant="outline"
              disabled={exportAudit.isPending || !stats?.total}
              onClick={() =>
                exportAudit.mutate(summaryParams, { onSuccess: ({ items }) => download(items) })
              }
            >
              {exportAudit.isPending ? (
                <Loader2 className="animate-spin" aria-hidden />
              ) : (
                <Download aria-hidden />
              )}
              Export CSV
            </Button>
          </>
        }
      />

      <StatGrid>
        <KpiCard
          label="Events"
          value={format.number(stats?.total ?? 0)}
          suffix={periodLabel}
          icon={Activity}
          tone="primary"
          trend={stats?.activity.map((bucket) => bucket.info + bucket.notice + bucket.critical)}
          footnote={
            list.activeFilterCount > 0 ? 'Matching the current filters' : 'Across all modules'
          }
        />
        <KpiCard
          label="Critical events"
          value={String(stats?.critical ?? 0)}
          icon={ShieldAlert}
          tone="danger"
          footnote={`${stats?.criticalOpen ?? 0} awaiting a second-admin review`}
        />
        <KpiCard
          label="Unique actors"
          value={String(stats?.uniqueActors ?? 0)}
          icon={Users}
          tone="info"
          footnote="People, integrations and scheduled jobs"
        />
        <KpiCard
          label="Exports & downloads"
          value={String(stats?.egress ?? 0)}
          icon={Download}
          tone="warning"
          footnote="Personal data that left the system"
        />
      </StatGrid>

      <QueryState query={summary} loading={<LoadingState rows={4} />}>
        {(loaded) => (
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
            <AuditActivityCard summary={loaded} />
            <ModuleBreakdownCard summary={loaded} />
          </div>
        )}
      </QueryState>

      <AuditEventsTable
        page={events.data}
        tableState={tableState}
        isLoading={events.isPending}
        isFetching={events.isPlaceholderData}
        onOpen={onOpen}
        empty={
          <EmptyState
            icon={ScrollText}
            title="No events found"
            description={
              list.activeFilterCount > 0
                ? 'Try clearing the search or filters.'
                : 'Nothing was recorded in this period.'
            }
          />
        }
        toolbar={(table) => (
          <DataTableToolbar
            table={table}
            search={
              <SearchInput
                key={searchResetKey}
                defaultValue={list.params.search}
                onSearch={list.setSearch}
                placeholder="Search events, people or IPs"
              />
            }
            filters={
              <AuditFilterBar
                values={list.filters}
                actors={actors.data ?? []}
                activeCount={list.activeFilterCount}
                onChange={list.setFilter}
                onReset={() => {
                  list.resetFilters();
                  setSearchResetKey((key) => key + 1);
                }}
              />
            }
          />
        )}
      />

      <AuditEventSheet
        event={selected}
        canReview={canReview}
        onOpenChange={(open) => !open && setSelectedId(null)}
        onReview={setReviewing}
      />
      <ReviewEventDialog event={reviewing} onOpenChange={(open) => !open && setReviewing(null)} />
    </PageTransition>
  );
}
