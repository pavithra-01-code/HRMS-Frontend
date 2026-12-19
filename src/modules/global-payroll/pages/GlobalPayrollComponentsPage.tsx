import { Component, History } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import type { GlobalPayrollComponentDetail } from '@/services/hrms/globalPayroll';

import { AddComponentForm } from '../components/AddComponentForm';
import { ComponentDrawer } from '../components/ComponentDrawer';
import { ComponentSummaryCards } from '../components/ComponentSummaryCards';
import { ComponentTable } from '../components/ComponentTable';
import { GlobalPayrollShell } from '../components/GlobalPayrollShell';
import {
  useActivateComponent,
  useDeactivateComponent,
  useDuplicateComponent,
  useGlobalPayrollComponent,
  useGlobalPayrollComponents,
  useGlobalPayrollComponentSummary,
  useGlobalPayrollCountries,
} from '../hooks/useGlobalPayroll';
import { formatShortDate, templateStatusTone } from '../utils/status';

export default function GlobalPayrollComponentsPage() {
  const [pageTab, setPageTab] = useState('components');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [countryFilter, setCountryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState('overview');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const listParams = useMemo(
    () => ({
      search: search.trim() || undefined,
      category: categoryFilter === 'all' ? undefined : categoryFilter,
      countryCode: countryFilter === 'all' ? undefined : countryFilter,
      status: statusFilter === 'all' ? undefined : statusFilter,
    }),
    [search, categoryFilter, countryFilter, statusFilter],
  );

  const summary = useGlobalPayrollComponentSummary();
  const components = useGlobalPayrollComponents(listParams);
  const countries = useGlobalPayrollCountries();
  const editing = useGlobalPayrollComponent(formOpen ? editingId : null);
  const duplicate = useDuplicateComponent();
  const activate = useActivateComponent();
  const deactivate = useDeactivateComponent();

  function openComponent(id: string, tab = 'overview') {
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

  function onSaved(component: GlobalPayrollComponentDetail) {
    setSelectedId(component.id);
    setDrawerTab('overview');
    setDrawerOpen(true);
  }

  async function onDuplicate(id: string) {
    setActionError(null);
    setActionMessage(null);
    try {
      const copy = await duplicate.mutateAsync(id);
      setActionMessage(`Duplicated as ${copy.name}.`);
      openComponent(copy.id);
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  }

  async function onActivate(id: string) {
    setActionError(null);
    setActionMessage(null);
    try {
      await activate.mutateAsync(id);
      setActionMessage('Component activated.');
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  }

  async function onDeactivate(id: string) {
    setActionError(null);
    setActionMessage(null);
    try {
      await deactivate.mutateAsync(id);
      setActionMessage('Component deactivated.');
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  }

  const versionRows = useMemo(
    () =>
      (components.data ?? []).map((row) => ({
        id: row.id,
        name: row.name,
        versionLabel: row.currentVersionLabel,
        status: row.status,
        category: row.category,
        lastUpdated: row.lastUpdated,
      })),
    [components.data],
  );

  return (
    <GlobalPayrollShell
      title="Global Components"
      description="Tenant-scoped company payroll component catalog with versioning for templates and workspace."
      actions={
        <Badge variant="secondary" className="bg-primary/12 text-primary">
          Global Payroll
        </Badge>
      }
    >
      <ComponentSummaryCards data={summary.data} loading={summary.isLoading} />

      {actionMessage ? (
        <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm">
          {actionMessage}
        </p>
      ) : null}

      {(summary.isError || components.isError || actionError) && (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
          {actionError ||
            (summary.isError ? getErrorMessage(summary.error) : getErrorMessage(components.error))}
        </p>
      )}

      <Tabs value={pageTab} onValueChange={setPageTab} className="gap-3">
        <TabsList variant="soft" className="h-auto flex-wrap">
          <TabsTrigger value="components" className="gap-1.5">
            <Component className="size-3.5" />
            Components
          </TabsTrigger>
          <TabsTrigger value="versions" className="gap-1.5">
            <History className="size-3.5" />
            Version history
          </TabsTrigger>
        </TabsList>

        <TabsContent value="components" className="mt-0">
          <ComponentTable
            rows={components.data ?? []}
            loading={components.isLoading}
            countryOptions={countries.data ?? []}
            search={search}
            onSearchChange={setSearch}
            categoryFilter={categoryFilter}
            onCategoryFilterChange={setCategoryFilter}
            countryFilter={countryFilter}
            onCountryFilterChange={setCountryFilter}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            onAdd={openCreate}
            onEdit={(row) => openEdit(row.id)}
            onOpen={(row) => openComponent(row.id)}
            onDuplicate={(row) => void onDuplicate(row.id)}
            onActivate={(row) => void onActivate(row.id)}
            onDeactivate={(row) => void onDeactivate(row.id)}
            onVersionHistory={(row) => openComponent(row.id, 'versions')}
          />
        </TabsContent>

        <TabsContent value="versions" className="mt-0">
          <div className="overflow-hidden rounded-xl border bg-card">
            <div className="border-b px-4 py-3">
              <h2 className="text-sm font-semibold">Current versions</h2>
              <p className="text-xs text-muted-foreground">
                Open a component drawer for full version history and activity.
              </p>
            </div>
            <ul className="divide-y">
              {versionRows.length === 0 ? (
                <li className="px-4 py-8 text-center text-sm text-muted-foreground">
                  No component versions to show.
                </li>
              ) : (
                versionRows.map((row) => (
                  <li key={row.id}>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-muted/40"
                      onClick={() => openComponent(row.id, 'versions')}
                    >
                      <div>
                        <p className="text-sm font-medium">{row.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {row.category} · {row.versionLabel} · {formatShortDate(row.lastUpdated)}
                        </p>
                      </div>
                      <StatusBadge label={row.status} tone={templateStatusTone(row.status)} />
                    </button>
                  </li>
                ))
              )}
            </ul>
          </div>
        </TabsContent>
      </Tabs>

      <ComponentDrawer
        componentId={selectedId}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onEdit={openEdit}
        initialTab={drawerTab}
      />

      <AddComponentForm
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing.data}
        onSaved={onSaved}
      />
    </GlobalPayrollShell>
  );
}
