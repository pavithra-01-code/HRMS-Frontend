import { Download, Eye, Package } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import type {
  DemoPackageInstallResult,
  DemoPackagePreviewResult,
} from '@/services/hrms/globalPayroll';

import { useWorkspaceContext } from '../context/WorkspaceContext';
import {
  useDemoPackageInstallations,
  useGlobalPayrollDemoPackages,
  useInstallDemoPackage,
  usePreviewDemoPackage,
} from '../hooks/useGlobalPayroll';
import { IndiaMappingPanel } from './IndiaMappingPanel';
import { WorkspaceModuleHeader } from './workspace/WorkspaceModuleHeader';

/** Country-pack demo install wizard (Draft by default; never auto-publishes). */
export function DemoPackageInstallPanel() {
  const workspace = useWorkspaceContext();
  const packages = useGlobalPayrollDemoPackages();
  const installations = useDemoPackageInstallations();
  const preview = usePreviewDemoPackage();
  const install = useInstallDemoPackage();

  const [packageCode, setPackageCode] = useState('IN_STANDARD_DEMO');
  const [previewResult, setPreviewResult] = useState<DemoPackagePreviewResult | null>(null);
  const [installResult, setInstallResult] = useState<DemoPackageInstallResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selected = useMemo(
    () => (packages.data ?? []).find((p) => p.packageCode === packageCode) ?? null,
    [packages.data, packageCode],
  );

  async function onPreview() {
    setError(null);
    setInstallResult(null);
    try {
      const result = await preview.mutateAsync({
        packageCode,
        organizationId: workspace.organizationId || undefined,
        legalEntityId: workspace.legalEntityId || undefined,
        profileId: workspace.profileId || undefined,
      });
      setPreviewResult(result);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function onInstall() {
    setError(null);
    try {
      const result = await install.mutateAsync({
        packageCode,
        organizationId: workspace.organizationId || undefined,
        legalEntityId: workspace.legalEntityId || undefined,
        profileId: workspace.profileId || undefined,
        installAsDraft: true,
      });
      setInstallResult(result);
      setPreviewResult(null);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  const busy = preview.isPending || install.isPending;

  return (
    <div className="flex h-full min-h-[420px] flex-col gap-3">
      <WorkspaceModuleHeader
        title="Demo Configuration Packages"
        description="Install country-specific Global Payroll demo catalogs (IN / AE / US / UK) as Draft. Idempotent — existing codes are skipped. Does not modify India V1."
        icon={<Package className="h-4 w-4" />}
      />

      <div className="grid gap-3 rounded-xl border bg-card p-4 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="space-y-3">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Package</p>
            <Select value={packageCode} onValueChange={setPackageCode}>
              <SelectTrigger className="mt-1 h-9">
                <SelectValue placeholder="Select package" />
              </SelectTrigger>
              <SelectContent>
                {(packages.data ?? []).map((pkg) => (
                  <SelectItem key={pkg.packageCode} value={pkg.packageCode}>
                    {pkg.countryCode} · {pkg.name} ({pkg.packageVersion})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selected ? (
            <div className="rounded-lg border bg-muted/20 px-3 py-2 text-sm">
              <p className="font-medium">{selected.name}</p>
              <p className="mt-1 text-xs text-muted-foreground">{selected.description}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Badge variant="outline">
                  {selected.componentCount} components
                </Badge>
                <Badge variant="outline">{selected.formulaCount} formulas</Badge>
                <Badge variant="outline">
                  {selected.statutoryRuleCount} statutory
                </Badge>
                <Badge variant="outline">{selected.policyCount} policies</Badge>
                <Badge variant="outline">
                  {selected.structureCount} structures
                </Badge>
              </div>
              <p className="mt-2 text-[11px] text-muted-foreground">
                Context: Org {workspace.organizationId ? 'selected' : '—'} · LE{' '}
                {workspace.legalEntityId ? 'selected' : '—'} · Profile{' '}
                {workspace.profileId ? 'selected' : '—'}
              </p>
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy || !packageCode}
              onClick={() => void onPreview()}
            >
              <Eye className="mr-1.5 h-3.5 w-3.5" />
              Preview
            </Button>
            <Button
              type="button"
              size="sm"
              className="bg-primary text-primary-foreground hover:bg-primary/90"
              disabled={busy || !packageCode}
              onClick={() => void onInstall()}
            >
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Install as Draft
            </Button>
          </div>

          {error ? (
            <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
              {error}
            </p>
          ) : null}

          {previewResult ? (
            <div className="rounded-lg border px-3 py-2 text-xs">
              <p className="font-semibold text-foreground">Preview</p>
              <p className="mt-1 text-muted-foreground">
                Create {previewResult.toCreate.length} · Existing{' '}
                {previewResult.existing.length} · Skip {previewResult.skip.length} · Conflicts{' '}
                {previewResult.conflicts.length}
              </p>
              {previewResult.toCreate.length > 0 ? (
                <p className="mt-1 break-words text-muted-foreground">
                  To create: {previewResult.toCreate.slice(0, 12).join(', ')}
                  {previewResult.toCreate.length > 12 ? '…' : ''}
                </p>
              ) : null}
            </div>
          ) : null}

          {installResult ? (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2 text-xs">
              <p className="font-semibold text-emerald-800">
                Installed {installResult.packageCode} ({installResult.status})
              </p>
              <p className="mt-1 text-emerald-700">
                Created {installResult.createdCount} · Skipped {installResult.skippedCount} ·
                Conflicts {installResult.conflictCount}
              </p>
              <p className="mt-1 text-muted-foreground">
                Records remain Draft until you Validate / Publish from the workspace modules.
              </p>
            </div>
          ) : null}
        </div>

        <div className="rounded-lg border bg-muted/40 p-3 dark:bg-muted/20">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Recent installations
          </p>
          <ul className="mt-2 max-h-72 space-y-2 overflow-y-auto text-xs">
            {(installations.data ?? []).slice(0, 8).map((row) => (
              <li key={row.id} className="rounded-md border bg-card px-2 py-1.5">
                <p className="font-medium">
                  {row.packageCode}{' '}
                  <span className="text-muted-foreground">v{row.packageVersion}</span>
                </p>
                <p className="text-muted-foreground">
                  {row.countryCode} · {row.status} · +{row.createdCount} / skip{' '}
                  {row.skippedCount}
                </p>
              </li>
            ))}
            {(installations.data ?? []).length === 0 ? (
              <li className="text-muted-foreground">No installations yet for this company.</li>
            ) : null}
          </ul>
        </div>
      </div>

      <IndiaMappingPanel />
    </div>
  );
}
