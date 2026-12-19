import { useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingState } from '@/components/feedback/LoadingState';
import { PageNotice } from '@/components/feedback/PageNotice';
import { useEssExitCase, useEssExitContext } from '@/modules/ess/hooks/useEssExit';
import { isoDate } from '@/modules/ess/utils/dates';
import { AssetHandoverPanel } from '@/modules/offboarding/components/asset-handover/AssetHandoverPanel';
import { statusTone } from '@/modules/ess/utils/statusTone';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { growthApi, workspaceKeys } from '@/services/hrms/workspace';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';

type ShellProps = { title: string; description?: string; children: ReactNode };

/** Employee Offboard → Asset Handover (payroll-style table, no stepper / next-steps). */
export function EmployeeAssetHandoverPage({
  Shell,
  Section,
}: {
  Shell: (props: ShellProps) => ReactNode;
  Section: (props: {
    title: string;
    description?: string;
    action?: ReactNode;
    children: ReactNode;
  }) => ReactNode;
}) {
  const queryClient = useQueryClient();
  const context = useEssExitContext();
  const open = context.data?.hasOpenExit === true;
  const exitCase = useEssExitCase(open || context.data?.available === true);
  const [handoverDate, setHandoverDate] = useState(isoDate(new Date()));
  const [handoverLocation, setHandoverLocation] = useState('');
  const [remarks, setRemarks] = useState('');

  const assets = useQuery({
    queryKey: [...workspaceKeys.exit, 'assets'] as const,
    queryFn: growthApi.exitAssets,
    enabled: context.data?.available === true,
  });
  const evidence = useQuery({
    queryKey: [...workspaceKeys.exit, 'asset-evidence'] as const,
    queryFn: growthApi.listAssetEvidence,
    enabled: context.data?.available === true,
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: workspaceKeys.exit });
  };

  const update = useMutation({
    mutationFn: (args: {
      id: string;
      body: { conditionAtReturn?: string; remarks?: string; markReturnRequested?: boolean };
    }) => growthApi.updateExitAsset(args.id, args.body),
    onSuccess: async () => {
      notify.success('Asset updated');
      await refresh();
    },
    onError: (error) => notify.error(error, 'Could not update asset'),
  });

  const acknowledge = useMutation({
    mutationFn: (args: {
      id: string;
      body: { conditionAtReceipt?: string; remarks?: string; reportIssue?: boolean };
    }) => growthApi.acknowledgeExitAsset(args.id, args.body),
    onSuccess: async () => {
      notify.success('Asset acknowledged');
      await refresh();
    },
    onError: (error) => notify.error(error, 'Could not acknowledge asset'),
  });

  const upload = useMutation({
    mutationFn: async (files: File[]) => {
      for (const file of files) await growthApi.uploadAssetEvidence(file);
    },
    onSuccess: async () => {
      notify.success('Evidence uploaded');
      await refresh();
    },
    onError: (error) => notify.error(error, 'Could not upload evidence'),
  });

  const submit = useMutation({
    mutationFn: async () =>
      growthApi.submitAssetHandover({
        handoverDate: handoverDate || null,
        handoverLocation: handoverLocation || 'Office / IT desk',
        remarks: remarks || null,
      }),
    onSuccess: async () => {
      notify.success('Submitted for HR / ops verification');
      await refresh();
    },
    onError: (error) => notify.error(error, 'Could not submit handover'),
  });

  if (context.isLoading) {
    return (
      <Shell title="Asset Handover" description="Record and verify company assets.">
        <LoadingState variant="page" />
      </Shell>
    );
  }

  if (context.isError) {
    return (
      <Shell title="Asset Handover">
        <PageNotice tone="danger">{getErrorMessage(context.error)}</PageNotice>
      </Shell>
    );
  }

  if (context.data && !context.data.available) {
    return (
      <Shell title="Asset Handover">
        <PageNotice>{context.data.blockedMessage || 'Exit is not available for this account.'}</PageNotice>
      </Shell>
    );
  }

  const ctx = context.data!;
  const packageStatus = exitCase.data?.assetHandoverPackageStatus ?? null;
  const handoverLabel =
    exitCase.data?.assetHandoverStatusLabel ||
    (packageStatus?.toUpperCase() === 'APPROVED'
      ? 'Returned'
      : packageStatus?.toUpperCase() === 'PENDING_APPROVAL'
        ? 'Pending Verification'
        : exitCase.data?.status ?? ctx.openExitStatus ?? 'Draft');
  const busy = update.isPending || acknowledge.isPending || upload.isPending || submit.isPending;
  const roleLine = [ctx.designationName, ctx.departmentName].filter(Boolean).join(' · ');
  const canEdit =
    packageStatus?.toUpperCase() !== 'PENDING_APPROVAL' &&
    packageStatus?.toUpperCase() !== 'APPROVED';

  return (
    <Shell
      title="Asset Handover"
      description="Record and verify the return of all company assets assigned to you."
    >
      <Section
        title="Asset Handover"
        description="Update condition and remarks for each assigned asset, then submit for verification."
        action={<StatusBadge label={handoverLabel} tone={statusTone(handoverLabel)} />}
      >
        <div className="space-y-4">
          <div
            className={cn(
              'flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-card/55 p-4',
              'backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]',
            )}
          >
            <PersonAvatar
              name={ctx.employeeName}
              code={ctx.employeeCode ?? undefined}
              size="md"
              previewable={false}
              className="size-11 ring-1 ring-primary/35 [&_[data-slot=avatar-fallback]]:bg-primary/20 [&_[data-slot=avatar-fallback]]:font-semibold [&_[data-slot=avatar-fallback]]:text-primary"
            />
            <div className="min-w-0">
              <p className="font-semibold">{ctx.employeeName}</p>
              <p className="text-sm text-muted-foreground">
                {[ctx.employeeCode, roleLine].filter(Boolean).join(' · ')}
              </p>
              <p className="text-xs text-muted-foreground">
                Manager: {ctx.reportingManagerName || '—'}
                {exitCase.data?.caseNumber ? ` · Case ${exitCase.data.caseNumber}` : ''}
              </p>
            </div>
          </div>

          {assets.isLoading || evidence.isLoading ? <LoadingState variant="rows" /> : null}
          {assets.isError ? (
            <PageNotice tone="danger">{getErrorMessage(assets.error)}</PageNotice>
          ) : (
            <AssetHandoverPanel
              mode="employee"
              assets={assets.data ?? []}
              evidence={evidence.data ?? []}
              busy={busy}
              canEdit={canEdit}
              packageStatus={packageStatus}
              handoverStatusLabel={handoverLabel}
              handoverDate={handoverDate}
              handoverLocation={handoverLocation}
              remarks={remarks}
              onHandoverDateChange={setHandoverDate}
              onHandoverLocationChange={setHandoverLocation}
              onRemarksChange={setRemarks}
              onSaveRow={async (id, patch) => {
                await update.mutateAsync({ id, body: patch });
              }}
              onAcknowledge={async (id, patch) => {
                await acknowledge.mutateAsync({ id, body: patch });
              }}
              onUploadEvidence={async (files) => {
                await upload.mutateAsync(files);
              }}
              onSubmit={async () => {
                await submit.mutateAsync();
              }}
            />
          )}
        </div>
      </Section>
    </Shell>
  );
}
