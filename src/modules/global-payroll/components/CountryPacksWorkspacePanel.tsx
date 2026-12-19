import { useMemo, useState } from 'react';

import { getErrorMessage } from '@/services/api/apiErrorHandler';
import type { GlobalPayrollCountryPackDetail } from '@/services/hrms/globalPayroll';

import {
  useGlobalPayrollCountryPack,
  useGlobalPayrollCountryPacks,
  useGlobalPayrollCountryPackSummary,
} from '../hooks/useGlobalPayroll';
import { AddCountryPackForm } from './AddCountryPackForm';
import { CountryPackDrawer } from './CountryPackDrawer';
import { CountryPackSummaryCards } from './CountryPackSummaryCards';
import { CountryPackTable } from './CountryPackTable';

/** Country packs for Payroll Setup step 3 and standalone country-packs page. */
export function CountryPacksWorkspacePanel() {
  const [search, setSearch] = useState('');
  const [regionFilter, setRegionFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState('overview');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const listParams = useMemo(
    () => ({
      search: search.trim() || undefined,
      region: regionFilter === 'all' ? undefined : regionFilter,
      status: statusFilter === 'all' ? undefined : statusFilter,
    }),
    [search, regionFilter, statusFilter],
  );

  const summary = useGlobalPayrollCountryPackSummary();
  const packs = useGlobalPayrollCountryPacks(listParams);
  const editing = useGlobalPayrollCountryPack(formOpen ? editingId : null);

  function openPack(id: string, tab = 'overview') {
    setSelectedId(id);
    setDrawerTab(tab);
    setDrawerOpen(true);
  }

  function openCreate() {
    setEditingId(null);
    setFormOpen(true);
  }

  function openEdit(id: string) {
    setEditingId(id);
    setFormOpen(true);
  }

  function onSaved(pack: GlobalPayrollCountryPackDetail) {
    setSelectedId(pack.id);
    setDrawerTab('overview');
    setDrawerOpen(true);
  }

  return (
    <div className="space-y-3">
      <CountryPackSummaryCards data={summary.data} loading={summary.isLoading} />

      {summary.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
          {getErrorMessage(summary.error)}
        </p>
      ) : null}

      {packs.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
          {getErrorMessage(packs.error)}
        </p>
      ) : null}

      <CountryPackTable
        rows={packs.data ?? []}
        loading={packs.isLoading}
        search={search}
        onSearchChange={setSearch}
        regionFilter={regionFilter}
        onRegionFilterChange={setRegionFilter}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        onAdd={openCreate}
        onEdit={(row) => openEdit(row.id)}
        onOpen={(row) => openPack(row.id)}
        onVersionHistory={(row) => openPack(row.id, 'versions')}
        onAssignedEntities={(row) => openPack(row.id, 'legal-entities')}
      />

      <CountryPackDrawer
        countryPackId={selectedId}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onEdit={openEdit}
        initialTab={drawerTab}
      />

      <AddCountryPackForm
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editingId ? editing.data : null}
        onSaved={onSaved}
      />
    </div>
  );
}
