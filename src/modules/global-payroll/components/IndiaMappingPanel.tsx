import { Eye, MapPinned } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import type {
  IndiaConfigurationMapPreviewResult,
  IndiaConfigurationMapResult,
} from '@/services/hrms/globalPayroll';

import {
  useApplyIndiaConfigurationMapping,
  usePreviewIndiaConfigurationMapping,
} from '../hooks/useGlobalPayroll';

/** Maps live India V1 (pay.*) config into gp.* Draft — separate from demo package catalog install. */
export function IndiaMappingPanel() {
  const preview = usePreviewIndiaConfigurationMapping();
  const apply = useApplyIndiaConfigurationMapping();

  const [previewResult, setPreviewResult] = useState<IndiaConfigurationMapPreviewResult | null>(
    null,
  );
  const [applyResult, setApplyResult] = useState<IndiaConfigurationMapResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onPreview() {
    setError(null);
    setApplyResult(null);
    try {
      setPreviewResult(await preview.mutateAsync());
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function onApply() {
    setError(null);
    try {
      const result = await apply.mutateAsync({ includeWarnings: true });
      setApplyResult(result);
      setPreviewResult(null);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  const busy = preview.isPending || apply.isPending;

  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-sm font-semibold">
            <MapPinned className="h-4 w-4" />
            Map India Payroll → Global Payroll
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Reads company India V1 config (components, formulas, statutory, structures, policies)
            and creates matching gp.* Draft records. Idempotent — existing codes are skipped, never
            overwritten. Does not modify India V1.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => void onPreview()}
          >
            <Eye className="mr-1.5 h-3.5 w-3.5" />
            Preview India Mapping
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={busy}
            onClick={() => void onApply()}
          >
            <MapPinned className="mr-1.5 h-3.5 w-3.5" />
            Apply India Mapping
          </Button>
        </div>
      </div>

      {error ? (
        <p className="mt-3 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
          {error}
        </p>
      ) : null}

      {previewResult ? (
        <div className="mt-3 rounded-lg border px-3 py-2 text-xs">
          <p className="font-semibold text-foreground">India mapping preview</p>
          <p className="mt-1 text-muted-foreground">
            Source: {previewResult.componentsFound} components · {previewResult.formulasDerivable}{' '}
            formulas · {previewResult.statutoryFound} statutory · {previewResult.structuresFound}{' '}
            structures · {previewResult.policiesFound} policies
          </p>
          <p className="mt-1 text-muted-foreground">
            To create {previewResult.toCreateCount} · Existing {previewResult.existingCount}
          </p>
          {previewResult.toCreate.length > 0 ? (
            <p className="mt-1 break-words text-muted-foreground">
              To create: {previewResult.toCreate.slice(0, 16).join(', ')}
              {previewResult.toCreate.length > 16 ? '…' : ''}
            </p>
          ) : null}
          {previewResult.warnings.length > 0 ? (
            <ul className="mt-2 list-disc space-y-0.5 pl-4 text-amber-800 dark:text-amber-200">
              {previewResult.warnings.slice(0, 8).map((w) => (
                <li key={w}>{w}</li>
              ))}
              {previewResult.warnings.length > 8 ? (
                <li>…and {previewResult.warnings.length - 8} more</li>
              ) : null}
            </ul>
          ) : null}
        </div>
      ) : null}

      {applyResult ? (
        <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2 text-xs dark:border-emerald-900 dark:bg-emerald-950/30">
          <p className="font-semibold text-emerald-800 dark:text-emerald-200">
            Mapped {applyResult.createdCount} · Skipped {applyResult.skippedCount}
          </p>
          {applyResult.created.length > 0 ? (
            <p className="mt-1 break-words text-emerald-700 dark:text-emerald-300">
              Created: {applyResult.created.slice(0, 16).join(', ')}
              {applyResult.created.length > 16 ? '…' : ''}
            </p>
          ) : null}
          {applyResult.warnings.length > 0 ? (
            <ul className="mt-2 list-disc space-y-0.5 pl-4 text-amber-800 dark:text-amber-200">
              {applyResult.warnings.slice(0, 6).map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          ) : null}
          <p className="mt-1 text-muted-foreground">
            Records remain Draft until you Validate / Publish from workspace modules.
          </p>
        </div>
      ) : null}
    </div>
  );
}
