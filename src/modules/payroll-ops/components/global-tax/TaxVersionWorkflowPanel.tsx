import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  globalTaxWorkspaceApi,
  globalTaxWorkspaceKeys,
  type TaxRuleVersion,
} from '@/services/hrms/globalTaxWorkspace';
import { notify } from '@/services/notification/toast.service';

type Props = {
  version: TaxRuleVersion;
  onClose: () => void;
};

function tone(status: string): 'success' | 'warning' | 'neutral' | 'danger' {
  const s = status.toLowerCase();
  if (s === 'published' || s === 'approved') return 'success';
  if (s === 'draft' || s === 'submitted' || s === 'underreview') return 'warning';
  if (s === 'withdrawn') return 'danger';
  return 'neutral';
}

function Meta({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="space-y-0.5">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-sm font-medium">{value ?? '—'}</div>
    </div>
  );
}

export function TaxVersionWorkflowPanel({ version, onClose }: Props) {
  const queryClient = useQueryClient();
  const [rejectReason, setRejectReason] = useState('');
  const [showReject, setShowReject] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const history = useQuery({
    queryKey: [...globalTaxWorkspaceKeys.all, 'history', version.publicId],
    queryFn: () => globalTaxWorkspaceApi.versionHistory(version.publicId),
    enabled: showHistory,
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: globalTaxWorkspaceKeys.all });
  };

  const transition = useMutation({
    mutationFn: ({ action, reason }: { action: string; reason?: string }) =>
      globalTaxWorkspaceApi.transitionVersion(version.publicId, action, reason),
    onSuccess: async (_data, vars) => {
      notify.success(`Version ${vars.action} succeeded`);
      setShowReject(false);
      setRejectReason('');
      await invalidate();
      onClose();
    },
    onError: (err) => notify.error(getErrorMessage(err)),
  });

  const revise = useMutation({
    mutationFn: () => globalTaxWorkspaceApi.revisePublished(version.publicId),
    onSuccess: async () => {
      notify.success('New draft revision created from published version');
      await invalidate();
      onClose();
    },
    onError: (err) => notify.error(getErrorMessage(err)),
  });

  const status = version.status;
  const busy = transition.isPending || revise.isPending;

  const confirm = (action: string, message: string) => {
    if (!window.confirm(message)) return;
    transition.mutate({ action });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge label={status} tone={tone(status)} />
        <span className="text-sm font-semibold">{version.versionNumber}</span>
        <span className="text-sm text-muted-foreground">
          {version.countryCode} · {version.templateCode}
        </span>
      </div>

      <div className="grid gap-3 rounded-lg border bg-muted/30 p-3 sm:grid-cols-2">
        <Meta label="Created by" value={version.createdBy ?? '—'} />
        <Meta label="Created date" value={version.createdDate ? new Date(version.createdDate).toLocaleString() : '—'} />
        <Meta label="Submitted by" value={version.submittedBy ?? '—'} />
        <Meta
          label="Submitted date"
          value={version.submittedDate ? new Date(version.submittedDate).toLocaleString() : '—'}
        />
        <Meta label="Reviewed by" value={version.reviewedBy ?? '—'} />
        <Meta
          label="Reviewed date"
          value={version.reviewedDate ? new Date(version.reviewedDate).toLocaleString() : '—'}
        />
        <Meta label="Approved by" value={version.approvedBy ?? '—'} />
        <Meta
          label="Approved date"
          value={version.approvedDate ? new Date(version.approvedDate).toLocaleString() : '—'}
        />
        <Meta label="Published by" value={version.publishedBy ?? '—'} />
        <Meta
          label="Published date"
          value={version.publishedDate ? new Date(version.publishedDate).toLocaleString() : '—'}
        />
        <Meta label="Effective from" value={version.effectiveFrom ?? '—'} />
        <Meta label="Effective to" value={version.effectiveTo ?? '—'} />
        {version.rejectionReason ? (
          <div className="sm:col-span-2">
            <Meta label="Rejection reason" value={version.rejectionReason} />
          </div>
        ) : null}
        {version.changeSummary ? (
          <div className="sm:col-span-2">
            <Meta label="Change summary" value={version.changeSummary} />
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-2">
        {status === 'Draft' ? (
          <Button
            type="button"
            disabled={busy}
            onClick={() =>
              confirm(
                'submit',
                `Submit ${version.versionNumber} for review? You will not be able to edit until it is rejected back to Draft.`,
              )
            }
          >
            Submit for Review
          </Button>
        ) : null}

        {status === 'Submitted' ? (
          <>
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => confirm('review', `Mark ${version.versionNumber} as Under Review?`)}
            >
              Start Review
            </Button>
            <Button
              type="button"
              disabled={busy}
              onClick={() =>
                confirm(
                  'approve',
                  `Approve ${version.versionNumber}? Maker cannot approve their own version.`,
                )
              }
            >
              Approve
            </Button>
            <Button type="button" variant="destructive" disabled={busy} onClick={() => setShowReject(true)}>
              Reject
            </Button>
          </>
        ) : null}

        {status === 'UnderReview' ? (
          <>
            <Button
              type="button"
              disabled={busy}
              onClick={() =>
                confirm('approve', `Approve ${version.versionNumber} after review?`)
              }
            >
              Approve
            </Button>
            <Button type="button" variant="destructive" disabled={busy} onClick={() => setShowReject(true)}>
              Reject
            </Button>
          </>
        ) : null}

        {status === 'Approved' ? (
          <>
            <Button
              type="button"
              disabled={busy}
              onClick={() =>
                confirm(
                  'publish',
                  `Publish ${version.versionNumber}? Published versions become immutable.`,
                )
              }
            >
              Publish
            </Button>
            <Button type="button" variant="destructive" disabled={busy} onClick={() => setShowReject(true)}>
              Reject
            </Button>
          </>
        ) : null}

        {status === 'Published' ? (
          <Button type="button" variant="secondary" disabled={busy} onClick={() => revise.mutate()}>
            Create New Draft Version
          </Button>
        ) : null}

        <Button type="button" variant="outline" onClick={() => setShowHistory((v) => !v)}>
          {showHistory ? 'Hide History' : 'View History'}
        </Button>
      </div>

      {showReject ? (
        <div className="space-y-2 rounded-lg border border-destructive/30 p-3">
          <Label>
            Rejection reason <span className="text-destructive">*</span>
          </Label>
          <Textarea
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Explain what must be corrected before re-submission"
          />
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => setShowReject(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={busy || !rejectReason.trim()}
              onClick={() => {
                if (!window.confirm('Reject this version and return it to Draft?')) return;
                transition.mutate({ action: 'reject', reason: rejectReason.trim() });
              }}
            >
              Confirm Reject
            </Button>
          </div>
        </div>
      ) : null}

      {showHistory ? (
        <div className="max-h-56 space-y-2 overflow-y-auto rounded-lg border p-3 text-sm">
          {history.isLoading ? <p className="text-muted-foreground">Loading history…</p> : null}
          {history.isError ? <p className="text-destructive">{getErrorMessage(history.error)}</p> : null}
          {(history.data ?? []).map((item) => (
            <div key={item.publicId} className="border-b border-border/60 pb-2 last:border-0">
              <div className="font-medium">
                {item.action}: {item.previousStatus ?? '—'} → {item.newStatus ?? '—'}
              </div>
              <div className="text-xs text-muted-foreground">
                {new Date(item.changedDate).toLocaleString()} · user {item.changedBy ?? '—'}
              </div>
              {item.notes ? <div className="text-xs">{item.notes}</div> : null}
            </div>
          ))}
          {!history.isLoading && (history.data?.length ?? 0) === 0 ? (
            <p className="text-muted-foreground">No history yet.</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
