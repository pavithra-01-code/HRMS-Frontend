import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ExternalLink, Laptop, PackagePlus, Search } from 'lucide-react';
import { Link } from 'react-router';
import { toast } from 'sonner';

import { assetKeys, assetsApi } from '@/services/hrms/assets';

interface OnboardingAssetsPanelProps {
  employeeId: number;
  employeeCode?: string | null;
  employeePublicId?: string | null;
}

export function OnboardingAssetsPanel({
  employeeId,
  employeeCode,
  employeePublicId,
}: OnboardingAssetsPanelProps) {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedAssetIds, setSelectedAssetIds] = useState<number[]>([]);
  const [condition, setCondition] = useState('Good');
  const [remarks, setRemarks] = useState('');
  const [customName, setCustomName] = useState('');
  const [customCategoryId, setCustomCategoryId] = useState('');
  const [customSerial, setCustomSerial] = useState('');

  const assignDeskHref = employeePublicId
    ? `/global-onboarding/assign-assets?employeeId=${encodeURIComponent(employeePublicId)}`
    : '/global-onboarding/assign-assets';

  const summaryQuery = useQuery({
    queryKey: ['gob-assets-summary', employeeId],
    queryFn: () => assetsApi.onboardingSummary(undefined, employeeId),
    enabled: employeeId > 0,
  });

  const allocationsQuery = useQuery({
    queryKey: assetKeys.allocations({ employeeId }),
    queryFn: () => assetsApi.allocations({ employeeId }),
    enabled: employeeId > 0,
  });

  const availableQuery = useQuery({
    queryKey: assetKeys.register({ assetStatus: 'Available', searchTerm: search }),
    queryFn: () =>
      assetsApi.assets({
        assetStatus: 'Available',
        searchTerm: search.trim() || undefined,
      }),
    enabled: employeeId > 0,
  });

  const categoriesQuery = useQuery({
    queryKey: assetKeys.categories,
    queryFn: () => assetsApi.categories(),
    enabled: employeeId > 0,
  });

  const invalidateAssetViews = () => {
    void qc.invalidateQueries({ queryKey: ['gob-assets-summary', employeeId] });
    void qc.invalidateQueries({ queryKey: assetKeys.all });
  };

  const assignMut = useMutation({
    mutationFn: () =>
      assetsApi.assignOnboarding({
        employeeId,
        employeePublicId: employeePublicId ?? undefined,
        assetIds: selectedAssetIds,
        conditionAtAllocation: condition,
        requiresAcknowledgement: true,
        remarks: remarks.trim() || 'Assigned via Global Onboarding Day-1 provisioning',
      }),
    onSuccess: () => {
      toast.success(
        `Assigned ${selectedAssetIds.length} asset(s) to ${employeeCode ?? 'employee'}. They will appear under My Assets after login.`,
      );
      setSelectedAssetIds([]);
      setRemarks('');
      invalidateAssetViews();
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : 'Unable to assign assets.');
    },
  });

  const customMut = useMutation({
    mutationFn: () => {
      const categoryId = Number(customCategoryId);
      if (!customName.trim() || !Number.isFinite(categoryId) || categoryId <= 0) {
        throw new Error('Custom asset name and category are required.');
      }
      return assetsApi.assignOnboardingCustom({
        employeeId,
        employeePublicId: employeePublicId ?? undefined,
        assetCategoryId: categoryId,
        assetName: customName.trim(),
        serialNumber: customSerial.trim() || null,
        conditionAtAllocation: condition,
        requiresAcknowledgement: true,
        remarks: remarks.trim() || 'Custom Day-1 asset via Global Onboarding',
      });
    },
    onSuccess: () => {
      toast.success(
        `Custom asset assigned to ${employeeCode ?? 'employee'}. Visible under employee My Assets.`,
      );
      setCustomName('');
      setCustomSerial('');
      setCustomCategoryId('');
      invalidateAssetViews();
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : 'Unable to assign custom asset.');
    },
  });

  const allocations = allocationsQuery.data?.items ?? [];
  const availableAssets = availableQuery.data?.items ?? [];
  const categoryRows = categoriesQuery.data?.items ?? [];
  const summary = summaryQuery.data;

  const toggleAsset = (id: number) => {
    setSelectedAssetIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  return (
    <div className="space-y-4 rounded-xl border border-[var(--gob-border)] bg-[var(--gob-bg-panel)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Laptop className="size-4 text-[var(--gob-gold)]" />
          <div>
            <h4 className="text-sm font-bold text-[var(--gob-text-primary)]">
              Day-1 IT &amp; Hardware Asset Provisioning ({employeeCode ?? `EMP #${employeeId}`})
            </h4>
            <p className="text-[11px] text-[var(--gob-text-muted)]">
              Assigned assets sync to HRMS inventory and appear under the employee&apos;s{' '}
              <strong className="text-[var(--gob-text-secondary)]">My Assets</strong> (
              <code className="text-[10px]">/me/assets</code>) after login.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {summary && (
            <div className="flex flex-wrap gap-2 text-[11px]">
              <span className="rounded-md bg-white/5 px-2.5 py-1 text-[var(--gob-text-secondary)]">
                Assigned: <strong>{summary.assigned}</strong>
              </span>
              <span className="rounded-md bg-emerald-500/15 px-2.5 py-1 text-emerald-300">
                Acknowledged: <strong>{summary.acknowledged}</strong>
              </span>
              <span className="rounded-md bg-amber-500/15 px-2.5 py-1 text-amber-300">
                Pending Ack: <strong>{summary.pendingAcknowledgement}</strong>
              </span>
            </div>
          )}
          <Link
            to={assignDeskHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--gob-border-gold)] bg-[var(--gob-gold-soft)] px-3 text-[11px] font-semibold text-[var(--gob-gold)]"
          >
            Open Assign Assets desk
            <ExternalLink className="size-3.5" />
          </Link>
        </div>
      </div>

      {allocations.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--gob-text-muted)]">
            Allocated Assets ({allocations.length})
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {allocations.map((a) => (
              <div
                key={a.assetAllocationId}
                className="flex items-center justify-between rounded-lg border border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] px-3 py-2 text-xs"
              >
                <div>
                  <p className="font-semibold text-[var(--gob-text-primary)]">
                    {a.assetName}{' '}
                    <span className="font-mono text-[10px] text-[var(--gob-gold)]">
                      {a.assetCode}
                    </span>
                  </p>
                  <p className="text-[10px] text-[var(--gob-text-muted)]">
                    {a.categoryName} {a.serialNumber ? `· S/N ${a.serialNumber}` : ''}
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    a.employeeAcknowledged
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-amber-500/15 text-amber-300'
                  }`}
                >
                  <CheckCircle2 className="size-3" />
                  {a.employeeAcknowledged ? 'Acknowledged' : a.allocationStatus}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2.5 border-t border-[var(--gob-border)] pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--gob-text-muted)]">
            Assign From Available Inventory
          </p>
          <div className="relative w-56">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[var(--gob-text-muted)]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search laptop, monitor, code…"
              className="gob-input h-8 w-full rounded-lg pl-8 pr-2.5 text-xs"
            />
          </div>
        </div>

        {availableAssets.length === 0 ? (
          <p className="rounded-lg border border-dashed border-[var(--gob-border)] p-4 text-center text-xs text-[var(--gob-text-muted)]">
            No available inventory assets match your search.
          </p>
        ) : (
          <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
            {availableAssets.slice(0, 20).map((asset) => {
              const checked = selectedAssetIds.includes(asset.assetId);
              return (
                <label
                  key={asset.assetId}
                  className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs transition ${
                    checked
                      ? 'border-[var(--gob-border-gold)] bg-[var(--gob-gold-soft)]'
                      : 'border-[var(--gob-border)] bg-[var(--gob-bg-secondary)] hover:border-[var(--gob-border-gold)]/50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleAsset(asset.assetId)}
                      className="size-3.5 accent-[var(--gob-gold)]"
                    />
                    <div>
                      <span className="font-semibold text-[var(--gob-text-primary)]">
                        {asset.assetName}
                      </span>{' '}
                      <span className="font-mono text-[10px] text-[var(--gob-gold)]">
                        ({asset.assetCode})
                      </span>
                      <p className="text-[10px] text-[var(--gob-text-muted)]">
                        {asset.categoryName}
                        {asset.serialNumber ? ` · S/N ${asset.serialNumber}` : ''}
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] text-[var(--gob-text-muted)]">
                    {asset.locationName || 'HQ'}
                  </span>
                </label>
              );
            })}
          </div>
        )}

        {selectedAssetIds.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--gob-border-gold)] bg-[var(--gob-gold-soft)] p-2.5">
            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
              className="gob-input h-8 rounded-lg px-2 text-xs"
            >
              <option value="New">New</option>
              <option value="Good">Good</option>
              <option value="Fair">Fair</option>
            </select>
            <input
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Handover remarks…"
              className="gob-input h-8 flex-1 rounded-lg px-2.5 text-xs"
            />
            <button
              type="button"
              disabled={assignMut.isPending}
              onClick={() => assignMut.mutate()}
              className="gob-btn-gold inline-flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-xs font-bold"
            >
              <PackagePlus className="size-3.5" />
              {assignMut.isPending ? 'Assigning…' : `Assign ${selectedAssetIds.length} Asset(s)`}
            </button>
          </div>
        )}
      </div>

      <div className="space-y-2 border-t border-[var(--gob-border)] pt-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--gob-text-muted)]">
          Or assign a custom / off-inventory asset
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <input
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder="Asset name (e.g. Access card)"
            className="gob-input h-8 rounded-lg px-2.5 text-xs"
          />
          <select
            value={customCategoryId}
            onChange={(e) => setCustomCategoryId(e.target.value)}
            className="gob-input h-8 rounded-lg px-2 text-xs"
          >
            <option value="">Category…</option>
            {categoryRows.map((c) => (
              <option key={c.assetCategoryId} value={String(c.assetCategoryId)}>
                {c.categoryName}
              </option>
            ))}
          </select>
          <input
            value={customSerial}
            onChange={(e) => setCustomSerial(e.target.value)}
            placeholder="Serial / tag (optional)"
            className="gob-input h-8 rounded-lg px-2.5 text-xs"
          />
          <button
            type="button"
            disabled={customMut.isPending || !customName.trim() || !customCategoryId}
            onClick={() => customMut.mutate()}
            className="gob-btn-gold inline-flex h-8 items-center justify-center gap-1.5 rounded-lg px-3.5 text-xs font-bold disabled:opacity-40"
          >
            <PackagePlus className="size-3.5" />
            {customMut.isPending ? 'Assigning…' : 'Assign Custom Asset'}
          </button>
        </div>
      </div>
    </div>
  );
}
