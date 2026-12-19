import { useMemo, useState } from 'react';

import { getErrorMessage } from '@/services/api/apiErrorHandler';
import type { GlobalPayrollLegalEntityDetail } from '@/services/hrms/globalPayroll';

import {
  useGlobalPayrollLegalEntities,
  useGlobalPayrollLegalEntity,
} from '../hooks/useGlobalPayroll';
import { AddLegalEntityForm } from './AddLegalEntityForm';
import { LegalEntityDrawer } from './LegalEntityDrawer';
import { LegalEntityTable } from './LegalEntityTable';

/** Legal entity CRUD for Payroll Setup step 2 and standalone legal-entities route. */
export function LegalEntitiesWorkspacePanel() {
  const [search, setSearch] = useState('');
  const [countryFilter, setCountryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const listParams = useMemo(
    () => ({
      search: search.trim() || undefined,
      countryCode: countryFilter === 'all' ? undefined : countryFilter,
      configurationStatus: statusFilter === 'all' ? undefined : statusFilter,
    }),
    [search, countryFilter, statusFilter],
  );

  const legalEntities = useGlobalPayrollLegalEntities(listParams);
  const editing = useGlobalPayrollLegalEntity(formOpen ? editingId : null);

  function openEntity(id: string) {
    setSelectedId(id);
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

  function onSaved(entity: GlobalPayrollLegalEntityDetail) {
    setSelectedId(entity.id);
    setDrawerOpen(true);
  }

  return (
    <div className="space-y-3">
      {legalEntities.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
          {getErrorMessage(legalEntities.error)}
        </p>
      ) : null}

      <LegalEntityTable
        rows={legalEntities.data ?? []}
        loading={legalEntities.isLoading}
        search={search}
        onSearchChange={setSearch}
        countryFilter={countryFilter}
        onCountryFilterChange={setCountryFilter}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        onAdd={openCreate}
        onEdit={(row) => openEdit(row.id)}
        onOpen={(row) => openEntity(row.id)}
      />

      <LegalEntityDrawer
        legalEntityId={selectedId}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onEdit={(id) => {
          setDrawerOpen(false);
          openEdit(id);
        }}
      />

      <AddLegalEntityForm
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing.data ?? null}
        onSaved={onSaved}
      />
    </div>
  );
}
