import { useMemo, useState } from 'react';

import { getErrorMessage } from '@/services/api/apiErrorHandler';
import type { GlobalPayrollOrganizationDetail } from '@/services/hrms/globalPayroll';

import {
  useGlobalPayrollCountries,
  useGlobalPayrollOrganization,
  useGlobalPayrollOrganizations,
  useGlobalPayrollOrganizationSummary,
} from '../hooks/useGlobalPayroll';
import { AddOrganizationForm } from './AddOrganizationForm';
import { LegalEntityDrawer } from './LegalEntityDrawer';
import { OrganizationDrawer } from './OrganizationDrawer';
import { OrganizationSummaryCards } from './OrganizationSummaryCards';
import { OrganizationTable } from './OrganizationTable';

/** Organizations CRUD for standalone page and Payroll Setup step 1. */
export function OrganizationsWorkspacePanel() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [countryFilter, setCountryFilter] = useState('all');
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null);
  const [orgDrawerOpen, setOrgDrawerOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingOrgId, setEditingOrgId] = useState<string | null>(null);
  const [selectedLegalEntityId, setSelectedLegalEntityId] = useState<string | null>(null);
  const [legalEntityDrawerOpen, setLegalEntityDrawerOpen] = useState(false);

  const listParams = useMemo(
    () => ({
      search: search.trim() || undefined,
      status: statusFilter === 'all' ? undefined : statusFilter,
      countryCode: countryFilter === 'all' ? undefined : countryFilter,
    }),
    [search, statusFilter, countryFilter],
  );

  const summary = useGlobalPayrollOrganizationSummary();
  const organizations = useGlobalPayrollOrganizations(listParams);
  const countries = useGlobalPayrollCountries();
  const editing = useGlobalPayrollOrganization(formOpen ? editingOrgId : null);

  function openOrg(id: string) {
    setSelectedOrgId(id);
    setOrgDrawerOpen(true);
  }

  function openCreate() {
    setEditingOrgId(null);
    setFormOpen(true);
  }

  function openEdit(id: string) {
    setEditingOrgId(id);
    setFormOpen(true);
  }

  function onSaved(org: GlobalPayrollOrganizationDetail) {
    setSelectedOrgId(org.id);
    setOrgDrawerOpen(true);
  }

  return (
    <div className="space-y-3">
      <OrganizationSummaryCards data={summary.data} loading={summary.isLoading} />

      {summary.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
          {getErrorMessage(summary.error)}
        </p>
      ) : null}

      {organizations.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
          {getErrorMessage(organizations.error)}
        </p>
      ) : null}

      <OrganizationTable
        rows={organizations.data ?? []}
        loading={organizations.isLoading}
        search={search}
        onSearchChange={setSearch}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        countryFilter={countryFilter}
        onCountryFilterChange={setCountryFilter}
        countryOptions={(countries.data ?? []).map((c) => ({ code: c.code, name: c.name }))}
        onAdd={openCreate}
        onEdit={(row) => openEdit(row.id)}
        onOpen={(row) => openOrg(row.id)}
      />

      <OrganizationDrawer
        organizationId={selectedOrgId}
        open={orgDrawerOpen}
        onOpenChange={setOrgDrawerOpen}
        onEdit={(id) => {
          setOrgDrawerOpen(false);
          openEdit(id);
        }}
        onOpenLegalEntity={(id) => {
          setSelectedLegalEntityId(id);
          setLegalEntityDrawerOpen(true);
        }}
      />

      <AddOrganizationForm
        open={formOpen}
        onOpenChange={(next) => {
          setFormOpen(next);
          if (!next) setEditingOrgId(null);
        }}
        editingId={editingOrgId}
        editing={editing.data ?? null}
        onSaved={onSaved}
      />

      <LegalEntityDrawer
        legalEntityId={selectedLegalEntityId}
        open={legalEntityDrawerOpen}
        onOpenChange={setLegalEntityDrawerOpen}
        onEdit={() => setLegalEntityDrawerOpen(false)}
      />
    </div>
  );
}
