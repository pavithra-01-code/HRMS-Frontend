import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';

import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import { HandoverStatusPill } from '@/modules/offboarding/components/asset-handover/HandoverStatusPill';
import {
  HANDOVER_STATUS,
  mapAssetHandoverStatusLabel,
} from '@/modules/offboarding/utils/assetHandoverStatus';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { offboardingApi, offboardingKeys } from '@/services/hrms/offboardings';

import { dayLabel } from '../utils/status';

/** Asset Handover snapshot for the Employee Offboarding wizard (no work-handover form). */
export function WizardAssetHandoverPanel({
  caseId,
  onRefreshed,
}: {
  caseId: string;
  onRefreshed?: () => void;
}) {
  const query = useQuery({
    queryKey: [...offboardingKeys.detail(caseId), 'asset-handover'],
    queryFn: () => offboardingApi.getAssetHandover(caseId),
  });

  const pkg = query.data;
  const statusLabel =
    pkg?.handoverStatusLabel ||
    (pkg
      ? mapAssetHandoverStatusLabel(
          pkg.status,
          pkg.totalCurrentCount,
          pkg.pendingAssetCount ?? Math.max(0, pkg.totalCurrentCount - pkg.returnedCount),
        )
      : HANDOVER_STATUS.notStarted);
  const pending =
    pkg?.pendingAssetCount ??
    (pkg ? Math.max(0, pkg.totalCurrentCount - pkg.returnedCount) : 0);
  const openExceptions = pkg?.openExceptionCount ?? pkg?.exceptions?.length ?? 0;
  const assets = pkg?.assets ?? [];

  return (
    <div className="mb-3 space-y-3">
      <div className="rounded-md border p-3 text-sm">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-xs uppercase text-muted-foreground">Asset handover status</p>
            <div className="mt-1">
              <HandoverStatusPill status={statusLabel} />
            </div>
          </div>
          <Button type="button" size="sm" variant="outline" asChild>
            <Link to={`/ops/offboarding/asset-handover?caseId=${encodeURIComponent(caseId)}`}>
              Open asset handover
            </Link>
          </Button>
        </div>

        {query.isLoading ? <LoadingState className="mt-3" rows={3} /> : null}
        {query.isError ? (
          <p className="mt-3 text-sm text-destructive">{getErrorMessage(query.error)}</p>
        ) : null}

        {pkg ? (
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <Stat label="Package" value={pkg.status || '—'} />
            <Stat
              label="Assets"
              value={`${pkg.returnedCount}/${pkg.totalCurrentCount} returned`}
            />
            <Stat label="Pending" value={String(pending)} />
            <Stat label="Exceptions" value={String(openExceptions)} />
            <Stat
              label="Handover date"
              value={pkg.handoverDate ? dayLabel(pkg.handoverDate) : '—'}
            />
            <Stat label="Received by" value={pkg.receivedByName || '—'} />
            <Stat label="Location" value={pkg.handoverLocation || '—'} />
            <Stat label="Due" value={pkg.handoverDueDate ? dayLabel(pkg.handoverDueDate) : '—'} />
            <Stat label="Manager" value={pkg.reportingManagerName || '—'} />
          </div>
        ) : null}
      </div>

      {assets.length > 0 ? (
        <div className="overflow-hidden rounded-lg border text-sm">
          <div className="border-b bg-muted/40 px-3 py-2 font-medium">
            Assigned assets ({assets.length})
          </div>
          <ul className="divide-y">
            {assets.map((asset) => (
              <li key={asset.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate font-medium">
                    {asset.assetName}
                    {asset.assetCode ? (
                      <span className="ml-1 text-muted-foreground">· {asset.assetCode}</span>
                    ) : null}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {[asset.assetCategory, asset.serialNumber].filter(Boolean).join(' · ') || '—'}
                  </p>
                </div>
                <StatusBadge
                  label={asset.allocationStatus || (asset.actualReturnDate ? 'Returned' : 'Pending')}
                  tone={
                    /return|clear|approv/i.test(asset.allocationStatus || '') || asset.actualReturnDate
                      ? 'success'
                      : 'warning'
                  }
                />
              </li>
            ))}
          </ul>
        </div>
      ) : query.isSuccess ? (
        <p className="rounded-md border border-dashed px-3 py-4 text-center text-sm text-muted-foreground">
          No assets on this asset handover package yet. Open the asset handover desk to assign or verify returns.
        </p>
      ) : null}

      {(pkg?.exceptions?.length ?? 0) > 0 ? (
        <div className="space-y-2">
          {pkg!.exceptions!
            .filter((item) => item.status === 'OPEN' || item.status === 'IN_PROGRESS')
            .map((item) => (
              <div key={item.id} className="rounded-md border p-3 text-sm">
                <p className="font-medium">
                  {item.category} · {item.severity}
                </p>
                <p className="text-muted-foreground">{item.reason}</p>
              </div>
            ))}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={query.isFetching}
          onClick={() => {
            void query.refetch().then(() => onRefreshed?.());
          }}
        >
          {query.isFetching ? 'Refreshing…' : 'Refresh asset handover'}
        </Button>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border/70 bg-muted/40 px-2.5 py-2">
      <p className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">{label}</p>
      <p className="mt-0.5 truncate text-sm font-semibold tabular-nums text-foreground">{value}</p>
    </div>
  );
}
