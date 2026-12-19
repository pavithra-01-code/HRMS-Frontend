import { useQuery } from '@tanstack/react-query';
import { Building2, Globe2, Layers3 } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router';

import { LoadingState } from '@/components/feedback/LoadingState';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  globalPayrollApi,
  globalPayrollKeys,
  type GlobalPayrollLegalEntityDetail,
} from '@/services/hrms/globalPayroll';

import { AddLegalEntityForm } from '../components/AddLegalEntityForm';
import { GlobalPayrollShell } from '../components/GlobalPayrollShell';
import { GlobalPayrollSummaryCards } from '../components/GlobalPayrollSummaryCards';
import { LegalEntityDrawer } from '../components/LegalEntityDrawer';
import { LegalEntityTable } from '../components/LegalEntityTable';
import {
  useGlobalPayrollCountries,
  useGlobalPayrollDashboard,
  useGlobalPayrollLegalEntities,
  useGlobalPayrollLegalEntity,
  useGlobalPayrollOrganizations,
} from '../hooks/useGlobalPayroll';
import { GLOBAL_PAYROLL_ROUTES } from '../constants/globalPayroll.constants';
import { formatShortDate } from '../utils/status';

export default function GlobalPayrollOverviewPage() {
  const [hubTab, setHubTab] = useState('organizations');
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

  const dashboard = useGlobalPayrollDashboard();
  const legalEntities = useGlobalPayrollLegalEntities(listParams);
  const organizations = useGlobalPayrollOrganizations();
  const countries = useGlobalPayrollCountries();
  const countryPacks = useQuery({
    queryKey: globalPayrollKeys.countryPacks(),
    queryFn: () => globalPayrollApi.listCountryPacks(),
  });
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
    <GlobalPayrollShell
      title="Global Payroll"
      description="Manage multi-country payroll for your organizations, legal entities and configurations."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={GLOBAL_PAYROLL_ROUTES.payrollSetup}
            className="inline-flex h-8 items-center rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90"
          >
            Open Payroll Setup
          </Link>
          <Badge variant="secondary" className="bg-primary/12 text-primary">
            New
          </Badge>
        </div>
      }
    >
      <GlobalPayrollSummaryCards data={dashboard.data} loading={dashboard.isLoading} />

      {dashboard.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
          {getErrorMessage(dashboard.error)}
        </p>
      ) : null}

      <Tabs value={hubTab} onValueChange={setHubTab} className="gap-3">
        <TabsList variant="soft" className="h-auto flex-wrap">
          <TabsTrigger value="organizations" className="gap-1.5">
            <Building2 className="size-3.5" />
            Organizations
          </TabsTrigger>
          <TabsTrigger value="legal-entities" className="gap-1.5">
            <Layers3 className="size-3.5" />
            Legal Entities
          </TabsTrigger>
          <TabsTrigger value="country-packs" className="gap-1.5">
            <Globe2 className="size-3.5" />
            Country Packs
          </TabsTrigger>
        </TabsList>

        <TabsContent value="legal-entities" className="mt-0 space-y-3">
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
        </TabsContent>

        <TabsContent value="organizations" className="mt-0">
          <PlaceholderPanel
            title="Organizations"
            subtitle="Company groups that own legal entities."
            loading={organizations.isLoading}
          >
            <div className="overflow-hidden rounded-xl border">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/40 text-left text-[11px] tracking-wide text-muted-foreground uppercase">
                  <tr>
                    <th className="px-3 py-2 font-medium">Organization</th>
                    <th className="px-3 py-2 font-medium">Code</th>
                    <th className="px-3 py-2 font-medium">Legal Entities</th>
                    <th className="px-3 py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(organizations.data ?? []).map((org) => (
                    <tr key={org.id} className="border-b last:border-0">
                      <td className="px-3 py-2.5 font-medium">{org.name}</td>
                      <td className="px-3 py-2.5 text-muted-foreground">{org.code}</td>
                      <td className="px-3 py-2.5 tabular-nums">{org.legalEntityCount}</td>
                      <td className="px-3 py-2.5">{org.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </PlaceholderPanel>
        </TabsContent>

        <TabsContent value="country-packs" className="mt-0">
          <PlaceholderPanel
            title="Country Packs"
            subtitle="Published packs available for legal entity adoption."
            loading={countryPacks.isLoading}
          >
            <div className="overflow-hidden rounded-xl border">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/40 text-left text-[11px] tracking-wide text-muted-foreground uppercase">
                  <tr>
                    <th className="px-3 py-2 font-medium">Pack</th>
                    <th className="px-3 py-2 font-medium">Country</th>
                    <th className="px-3 py-2 font-medium">Version</th>
                    <th className="px-3 py-2 font-medium">Currency</th>
                    <th className="px-3 py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(countryPacks.data ?? []).map((pack) => (
                    <tr key={pack.id} className="border-b last:border-0">
                      <td className="px-3 py-2.5">
                        <p className="font-medium">{pack.name}</p>
                        <p className="text-xs text-muted-foreground">{pack.code}</p>
                      </td>
                      <td className="px-3 py-2.5">{pack.countryCode}</td>
                      <td className="px-3 py-2.5">
                        {pack.currentVersionLabel ?? pack.versionLabel ?? '—'}
                      </td>
                      <td className="px-3 py-2.5">{pack.currencyCode}</td>
                      <td className="px-3 py-2.5">{pack.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Development templates only — not legal compliance certification. Manage packs at
              Country Packs. Supported countries:{' '}
              {(countries.data ?? []).map((c) => c.name).join(', ') || '—'}.
            </p>
          </PlaceholderPanel>
        </TabsContent>
      </Tabs>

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
    </GlobalPayrollShell>
  );
}

function PlaceholderPanel({
  title,
  subtitle,
  loading,
  children,
}: {
  title: string;
  subtitle: string;
  loading?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border bg-card">
      <header className="border-b px-4 py-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
      </header>
      <div className="p-4">
        {loading ? <LoadingState /> : children}
        {!loading ? (
          <p className="sr-only">Updated {formatShortDate(new Date().toISOString())}</p>
        ) : null}
      </div>
    </section>
  );
}
