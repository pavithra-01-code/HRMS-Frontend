import { useMemo, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { Copy, Download, Network, Plus, RotateCcw, Search } from 'lucide-react';
import { toast } from 'sonner';

import { PERMISSION_CONFIG } from '@/config/permissionConfig';
import { checkPermission, PERMISSIONS } from '@/permissions/permissions';
import { usePermissionStore } from '@/stores/permission/permission.store';
import { cn } from '@/utils/cn';

import { FlowPreviewDialog } from '../components/FlowPreviewDialog';
import { GlobalOnboardingLayout } from '../components/GlobalOnboardingLayout';
import { CreatePackDialog } from '../components/PackDialogs';
import {
  ArchivePackDialog,
  DeleteDraftPackDialog,
  ImportTemplateDrawer,
  PackAuditHistoryDrawer,
  PackCloneSelectorDrawer,
  PackVersionHistoryDrawer,
  UseTemplateDrawer,
} from '../components/PackManagementDrawers';
import { PackManagementTable } from '../components/PackManagementTable';
import { PackStarterTemplatesSection } from '../components/PackStarterTemplatesSection';
import { GLOBAL_ONBOARDING_ROUTES } from '../constants/globalOnboarding.constants';
import {
  useArchiveGobConfiguration,
  useCloneGobConfiguration,
  useCreateGobConfiguration,
  useDeleteDraftGobConfiguration,
  useGobAuditLogs,
  useGobConfigurations,
  useGobPackFacets,
  useGobStarterTemplates,
  useGobVersions,
  useImportGobTemplate,
  useRestoreGobConfiguration,
  useRestoreGobVersionToDraft,
  useUseStarterTemplate,
} from '../hooks/useGlobalOnboarding';
import type {
  GobConfigurationSummary,
  GobPackCategoryTab,
  GobStarterTemplate,
} from '../types/globalOnboarding.types';

function getErrorMessage(err: unknown): string {
  if (err instanceof Error && err.message) return err.message;
  return 'An unexpected error occurred.';
}

const VALID_TABS = new Set<GobPackCategoryTab>(['all', 'india', 'uae', 'other']);

export default function OnboardingPacksPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  // RBAC check using existing HRMS permission store
  const granted = usePermissionStore((s) => s.granted);
  const bypass = usePermissionStore((s) => s.bypass);
  const canConfigure = checkPermission(
    { granted, bypass, wildcards: PERMISSION_CONFIG.wildcards },
    { permission: PERMISSIONS.GLOBAL_ONBOARDING.CONFIGURE },
  );

  // URL-synced filters & category tab
  const rawTab = (searchParams.get('tab') || 'all').toLowerCase() as GobPackCategoryTab;
  const activeTab: GobPackCategoryTab = VALID_TABS.has(rawTab) ? rawTab : 'all';
  const countryCode = searchParams.get('country') || '';
  const companyId = searchParams.get('companyId') || '';
  const legalEntity = searchParams.get('legalEntity') || '';
  const employeeType = searchParams.get('employeeType') || '';
  const status = searchParams.get('status') || '';
  const search = searchParams.get('q') || '';
  const sortBy = searchParams.get('sortBy') || 'updated';
  const sortDir = (searchParams.get('sortDir') === 'asc' ? 'asc' : 'desc') as 'asc' | 'desc';

  // Drawer & dialog states
  const [createOpen, setCreateOpen] = useState(() => location.pathname.endsWith('/create'));
  const [importOpen, setImportOpen] = useState(false);
  const [cloneTarget, setCloneTarget] = useState<GobConfigurationSummary | null>(null);
  const [cloneDrawerOpen, setCloneDrawerOpen] = useState(false);
  const [useTemplateTarget, setUseTemplateTarget] = useState<GobStarterTemplate | null>(null);
  const [previewPackId, setPreviewPackId] = useState<string | null>(null);
  const [versionsPack, setVersionsPack] = useState<GobConfigurationSummary | null>(null);
  const [auditPack, setAuditPack] = useState<GobConfigurationSummary | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<GobConfigurationSummary | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<GobConfigurationSummary | null>(null);

  const queryFilters = useMemo(
    () => ({
      category: activeTab,
      countryCode: countryCode || undefined,
      companyId: companyId || undefined,
      legalEntity: legalEntity || undefined,
      employeeType: employeeType || undefined,
      status: status || undefined,
      search: search.trim() || undefined,
      sortBy,
      sortDir,
    }),
    [activeTab, countryCode, companyId, legalEntity, employeeType, status, search, sortBy, sortDir],
  );

  const packsQuery = useGobConfigurations(queryFilters);
  const allPacksForCloneQuery = useGobConfigurations({ category: 'all' });
  const facetsQuery = useGobPackFacets();
  const templatesQuery = useGobStarterTemplates();
  const versionsQuery = useGobVersions(versionsPack?.id ?? null, Boolean(versionsPack));
  const auditQuery = useGobAuditLogs(auditPack?.id ?? null, Boolean(auditPack));

  const createPack = useCreateGobConfiguration();
  const clonePack = useCloneGobConfiguration();
  const useTemplate = useUseStarterTemplate();
  const importTemplate = useImportGobTemplate();
  const archivePack = useArchiveGobConfiguration();
  const restorePack = useRestoreGobConfiguration();
  const restoreVersion = useRestoreGobVersionToDraft();
  const deleteDraft = useDeleteDraftGobConfiguration();

  const packs = packsQuery.data ?? [];
  const facets = facetsQuery.data;
  const templates = templatesQuery.data ?? [];

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams);
    if (!value) next.delete(key);
    else next.set(key, value);
    setSearchParams(next, { replace: true });
  }

  function handleSelectTab(tab: GobPackCategoryTab) {
    const next = new URLSearchParams(searchParams);
    if (tab === 'all') next.delete('tab');
    else next.set('tab', tab);
    // Clear conflicting country filter when switching country category tabs
    if (tab === 'india' || tab === 'uae' || tab === 'other') {
      next.delete('country');
    }
    setSearchParams(next, { replace: true });
  }

  function handleResetFilters() {
    const next = new URLSearchParams();
    if (activeTab !== 'all') next.set('tab', activeTab);
    setSearchParams(next, { replace: true });
  }

  function handleSort(column: string) {
    const next = new URLSearchParams(searchParams);
    if (sortBy === column) {
      next.set('sortDir', sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      next.set('sortBy', column);
      next.set('sortDir', column === 'updated' ? 'desc' : 'asc');
    }
    setSearchParams(next, { replace: true });
  }

  function openPackConfigurator(pack: { id: string; countryCode: string }) {
    navigate(
      `${GLOBAL_ONBOARDING_ROUTES.packs}/${encodeURIComponent(pack.id)}/configure?country=${encodeURIComponent(pack.countryCode)}&packId=${encodeURIComponent(pack.id)}`,
    );
  }

  const hasActiveFilters = Boolean(
    countryCode || companyId || legalEntity || employeeType || status || search.trim(),
  );

  const categoryTabs: Array<{ key: GobPackCategoryTab; label: string; count?: number }> = [
    { key: 'all', label: 'All Packs', count: facets?.allCount },
    { key: 'india', label: 'India Packs', count: facets?.indiaCount },
    { key: 'uae', label: 'UAE Packs', count: facets?.uaeCount },
    { key: 'other', label: 'Other Countries', count: facets?.otherCount },
  ];

  return (
    <GlobalOnboardingLayout>
      {/* Header matching Reference Upper Section */}
      <header className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-start gap-2.5">
          <div className="gob-icon-badge mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg">
            <Network className="size-4" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-semibold tracking-tight text-[var(--gob-text-primary)]">
              Candidate Flow Configuration
            </h1>
            <p className="mt-0.5 text-xs text-[var(--gob-text-secondary)]">
              Create, manage and customize onboarding journeys for different countries, companies,
              roles and employee categories.
            </p>
          </div>
        </div>

        {canConfigure && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="gob-btn-ghost inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium"
            >
              <Download className="size-3.5 text-[var(--gob-gold)]" />
              Import Template
            </button>

            <button
              type="button"
              disabled={(allPacksForCloneQuery.data?.length ?? packs.length) === 0}
              onClick={() => {
                setCloneTarget(null);
                setCloneDrawerOpen(true);
              }}
              className="gob-btn-ghost inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium disabled:opacity-40"
            >
              <Copy className="size-3.5 text-[var(--gob-gold)]" />
              Clone Pack
            </button>

            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="gob-btn-gold inline-flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-xs"
            >
              <Plus className="size-3.5" />
              Create New Pack
            </button>
          </div>
        )}
      </header>

      {/* Pack Category Tabs (Underline Gold Style matching Reference) */}
      <div
        role="tablist"
        aria-label="Onboarding pack categories"
        className="flex items-center gap-5 border-b border-[var(--gob-border)]"
      >
        {categoryTabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleSelectTab(tab.key)}
              className={cn(
                'relative pb-2.5 text-xs font-medium transition-colors',
                isActive
                  ? 'text-[var(--gob-gold-light)]'
                  : 'text-[var(--gob-text-secondary)] hover:text-[var(--gob-text-primary)]',
              )}
            >
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span className="ml-1 tabular-nums opacity-85">({tab.count})</span>
              )}
              {isActive && (
                <span className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-[var(--gob-gold)]" />
              )}
            </button>
          );
        })}
      </div>

      {/* Compact Single-Row Filter Bar matching Reference */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Country */}
        <div className="flex min-w-[125px] flex-1 flex-col sm:flex-initial">
          <select
            aria-label="Filter by Country"
            value={countryCode}
            onChange={(e) => updateParam('country', e.target.value)}
            className="gob-input h-8 rounded-lg px-2.5 text-xs"
          >
            <option value="">Country: All</option>
            {(facets?.countries ?? []).map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Company */}
        <div className="flex min-w-[130px] flex-1 flex-col sm:flex-initial">
          <select
            aria-label="Filter by Company"
            value={companyId}
            onChange={(e) => updateParam('companyId', e.target.value)}
            className="gob-input h-8 rounded-lg px-2.5 text-xs"
          >
            <option value="">Company: All</option>
            {(facets?.companies ?? []).map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Legal Entity */}
        <div className="flex min-w-[125px] flex-1 flex-col sm:flex-initial">
          <select
            aria-label="Filter by Legal Entity"
            value={legalEntity}
            onChange={(e) => updateParam('legalEntity', e.target.value)}
            className="gob-input h-8 rounded-lg px-2.5 text-xs"
          >
            <option value="">Legal Entity: All</option>
            {(facets?.legalEntities ?? []).map((le) => (
              <option key={le} value={le}>
                {le}
              </option>
            ))}
          </select>
        </div>

        {/* Employee Type */}
        <div className="flex min-w-[130px] flex-1 flex-col sm:flex-initial">
          <select
            aria-label="Filter by Employee Type"
            value={employeeType}
            onChange={(e) => updateParam('employeeType', e.target.value)}
            className="gob-input h-8 rounded-lg px-2.5 text-xs"
          >
            <option value="">Employee Type: All</option>
            {(facets?.employeeTypes ?? []).map((et) => (
              <option key={et} value={et}>
                {et}
              </option>
            ))}
          </select>
        </div>

        {/* Status */}
        <div className="flex min-w-[115px] flex-1 flex-col sm:flex-initial">
          <select
            aria-label="Filter by Status"
            value={status}
            onChange={(e) => updateParam('status', e.target.value)}
            className="gob-input h-8 rounded-lg px-2.5 text-xs"
          >
            <option value="">Status: All</option>
            {(facets?.statuses ?? ['Draft', 'Published', 'Archived']).map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        {/* Search */}
        <div className="relative min-w-[190px] flex-1">
          <input
            type="text"
            value={search}
            onChange={(e) => updateParam('q', e.target.value)}
            placeholder="Search by pack name or code.."
            className="gob-input h-8 w-full rounded-lg pr-8 pl-3 text-xs"
          />
          <Search className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-[var(--gob-gold-secondary)]" />
        </div>

        {/* Reset */}
        <button
          type="button"
          disabled={!hasActiveFilters}
          onClick={handleResetFilters}
          className="gob-btn-ghost inline-flex h-8 items-center gap-1 rounded-lg px-3 text-xs font-medium disabled:opacity-45"
        >
          <RotateCcw className="size-3" />
          Reset
        </button>
      </div>

      {/* Pack Management Table */}
      <PackManagementTable
        packs={packs}
        isLoading={packsQuery.isLoading}
        isError={packsQuery.isError}
        errorMessage={packsQuery.error ? getErrorMessage(packsQuery.error) : undefined}
        canConfigure={canConfigure}
        sortBy={sortBy}
        sortDir={sortDir}
        onSort={handleSort}
        onRetry={() => void packsQuery.refetch()}
        onPreview={(pack) => setPreviewPackId(pack.id)}
        onClone={(pack) => {
          setCloneTarget(pack);
          setCloneDrawerOpen(true);
        }}
        onEdit={(pack) => openPackConfigurator(pack)}
        onVersions={(pack) => setVersionsPack(pack)}
        onAudit={(pack) => setAuditPack(pack)}
        onArchive={(pack) => setArchiveTarget(pack)}
        onRestore={async (pack) => {
          try {
            await restorePack.mutateAsync(pack.id);
            toast.success(`Restored "${pack.name}"`);
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
        }}
        onDeleteDraft={(pack) => setDeleteTarget(pack)}
        onCreatePack={() => setCreateOpen(true)}
        onImportTemplate={() => setImportOpen(true)}
      />

      {/* ─── Right-Side Drawers & Confirmation Dialogs ─── */}

      <CreatePackDialog
        open={createOpen}
        defaultCountryCode={activeTab === 'uae' ? 'AE' : 'IN'}
        isSubmitting={createPack.isPending}
        onClose={() => setCreateOpen(false)}
        onSubmit={async (payload) => {
          try {
            const created = await createPack.mutateAsync(payload);
            setCreateOpen(false);
            toast.success(`Created pack "${created.name}"`);
            openPackConfigurator(created);
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
        }}
      />

      <UseTemplateDrawer
        template={useTemplateTarget}
        open={Boolean(useTemplateTarget)}
        isSubmitting={useTemplate.isPending}
        onClose={() => setUseTemplateTarget(null)}
        onSubmit={async (templateCode, payload) => {
          try {
            const created = await useTemplate.mutateAsync({ templateCode, payload });
            setUseTemplateTarget(null);
            toast.success(`Created draft pack "${created.name}" from template`);
            openPackConfigurator(created);
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
        }}
      />

      <ImportTemplateDrawer
        templates={templates}
        open={importOpen}
        isSubmitting={importTemplate.isPending}
        onClose={() => setImportOpen(false)}
        onSubmit={async (payload) => {
          try {
            const imported = await importTemplate.mutateAsync(payload);
            setImportOpen(false);
            toast.success(`Imported "${imported.name}" as Draft`);
            openPackConfigurator(imported);
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
        }}
      />

      <PackCloneSelectorDrawer
        packs={allPacksForCloneQuery.data ?? packs}
        initialPack={cloneTarget}
        open={cloneDrawerOpen}
        isSubmitting={clonePack.isPending}
        onClose={() => {
          setCloneDrawerOpen(false);
          setCloneTarget(null);
        }}
        onSubmit={async (sourceId, payload) => {
          try {
            const cloned = await clonePack.mutateAsync({ id: sourceId, payload });
            setCloneDrawerOpen(false);
            setCloneTarget(null);
            toast.success(`Cloned pack as "${cloned.name}"`);
            openPackConfigurator(cloned);
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
        }}
      />

      <FlowPreviewDialog
        configurationId={previewPackId}
        open={Boolean(previewPackId)}
        onClose={() => setPreviewPackId(null)}
      />

      <PackVersionHistoryDrawer
        pack={versionsPack}
        versions={versionsQuery.data ?? []}
        isLoading={versionsQuery.isLoading}
        canConfigure={canConfigure}
        isRestoring={restoreVersion.isPending}
        open={Boolean(versionsPack)}
        onClose={() => setVersionsPack(null)}
        onRestoreVersion={async (pack, version) => {
          try {
            const restored = await restoreVersion.mutateAsync({
              configurationId: pack.id,
              versionId: version.id,
            });
            setVersionsPack(null);
            toast.success(`Restored v${version.versionNumber}.0 into editable draft`);
            openPackConfigurator(restored);
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
        }}
      />

      <PackAuditHistoryDrawer
        pack={auditPack}
        logs={auditQuery.data ?? []}
        isLoading={auditQuery.isLoading}
        open={Boolean(auditPack)}
        onClose={() => setAuditPack(null)}
      />

      <ArchivePackDialog
        pack={archiveTarget}
        open={Boolean(archiveTarget)}
        isSubmitting={archivePack.isPending}
        onClose={() => setArchiveTarget(null)}
        onConfirm={async (pack) => {
          try {
            await archivePack.mutateAsync(pack.id);
            setArchiveTarget(null);
            toast.success(`Archived "${pack.name}"`);
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
        }}
      />

      <DeleteDraftPackDialog
        pack={deleteTarget}
        open={Boolean(deleteTarget)}
        isSubmitting={deleteDraft.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async (pack) => {
          try {
            await deleteDraft.mutateAsync(pack.id);
            setDeleteTarget(null);
            toast.success(`Deleted draft "${pack.name}"`);
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
        }}
      />
    </GlobalOnboardingLayout>
  );
}
