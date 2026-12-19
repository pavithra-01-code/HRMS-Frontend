import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Wallet } from 'lucide-react';

import { CompactFormSheet, CompactSummaryCard } from '@/components/common/CompactFormSheet';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { settlementComplete } from '@/modules/offboarding/utils/settlementStatus';
import {
  offboardingApi,
  type DeactivationReadiness,
  type OffboardingDetail,
  type OffboardingDocument,
  type OffboardingSettlement,
  type SettlementCalculation,
  type SettlementLine,
} from '@/services/hrms/offboardings';
import { notify } from '@/services/notification/toast.service';

import { WizardAssetHandoverPanel } from '../components/WizardAssetHandoverPanel';
import { dayLabel, lifecycleTone } from '../utils/status';

/**
 * Employee Offboarding pipeline shown in the wizard.
 * Backend may still emit finer nextActionKey values; map them into these six statuses.
 */
const PIPELINE_STEPS = [
  { key: 'request', title: 'Relieving letter request', short: 'Request' },
  { key: 'approval', title: 'Approval', short: 'Approval' },
  { key: 'handover', title: 'Asset handover', short: 'Handover' },
  { key: 'feedback', title: 'Feedback', short: 'Feedback' },
  { key: 'documents', title: 'Exit document', short: 'Documents' },
  { key: 'settlement', title: 'Final settlement', short: 'Settlement' },
] as const;

type PipelineKey = (typeof PIPELINE_STEPS)[number]['key'];

/** Final Settlement desk: one status (actions for pay / deactivate stay inside the panel). */
const SETTLEMENT_FLOW_STEPS = [
  { key: 'settlement', title: 'Final settlement', short: 'Settlement' },
] as const;

const HINTS: Record<string, string> = {
  submit: 'Employee submits the relieving / exit letter request for review.',
  manager: 'Reporting manager must approve or reject this resignation.',
  hr: 'Confirm last working day, then approve. Confirmed LWD is required for letters.',
  startExit: 'Start the exit process to unlock asset handover and the remaining pipeline.',
  handover: 'Asset returns and verification come from the Asset Handover desk only.',
  clearance: 'Close open assets and resolve exceptions on the Asset Handover desk.',
  interview: 'Collect exit feedback before documents and settlement.',
  settlement:
    'Pull pending salary and statutory amounts from payroll through the confirmed LWD, review lines, submit for Finance approval, then record payment. After Paid, deactivate the account if required.',
  letters: 'Generate letters, submit for approval, approve, then publish. Creating a new version keeps prior published copies for audit.',
  email: 'Verify personal email, then email published letters to that address.',
  deactivate: 'Settlement is paid. Review readiness, then deactivate login access.',
  complete: 'Close the case after settlement (and account deactivation when required).',
  hold: 'Resume the case to continue the exit wizard.',
  closed: 'This case is closed. Use Reopen if needed.',
};

const PIPELINE_HINTS: Record<PipelineKey, string> = {
  request: HINTS.submit!,
  approval: 'Manager and HR approve the relieving letter request and confirm last working day.',
  handover: 'Complete asset handover (returns & verification) before feedback and documents.',
  feedback: 'Assign and complete exit feedback for this employee.',
  documents: 'Generate, approve, publish, and email exit documents.',
  settlement: HINTS.settlement!,
};

/** Collapse backend action keys into the six Employee Offboarding statuses. */
function toPipelineKey(rawKey: string): PipelineKey {
  switch (rawKey) {
    case 'submit':
      return 'request';
    case 'manager':
    case 'hr':
      return 'approval';
    case 'startExit':
    case 'handover':
    case 'clearance':
      return 'handover';
    case 'interview':
      return 'feedback';
    case 'letters':
    case 'email':
      return 'documents';
    case 'settlement':
    case 'deactivate':
    case 'complete':
    case 'hold':
    case 'closed':
      return 'settlement';
    default:
      return 'request';
  }
}

function settlementFlowKey(detail: OffboardingDetail): 'settlement' | 'deactivate' | 'complete' {
  if (!settlementComplete(detail.finalSettlementDocumentStatus)) return 'settlement';
  if (!detail.accountDeactivated) return 'deactivate';
  return 'complete';
}

function pipelineStepTitle(pipelineKey: PipelineKey, rawKey: string, nextAction: string) {
  if (pipelineKey === 'approval') {
    if (rawKey === 'manager') return 'Manager approval';
    if (rawKey === 'hr') return 'HR approval & LWD';
  }
  if (pipelineKey === 'handover' && rawKey === 'startExit') return 'Start exit process';
  if (pipelineKey === 'documents' && rawKey === 'email') return 'Send exit documents';
  if (pipelineKey === 'settlement' && (rawKey === 'deactivate' || rawKey === 'complete')) {
    return nextAction || 'Account closure';
  }
  return PIPELINE_STEPS.find((step) => step.key === pipelineKey)?.title ?? nextAction;
}

export function OffboardingWizardDialog({
  detail,
  onClose,
  onChanged,
  canApprove = true,
  /** Desk focus: letters-only or settlement→deactivate flow (skip middle exit steps). */
  focusStep,
}: {
  detail: OffboardingDetail;
  onClose: () => void;
  onChanged: (detail: OffboardingDetail) => void;
  canApprove?: boolean;
  focusStep?: 'letters' | 'settlement';
}) {
  const [busy, setBusy] = useState(false);
  const [prompt, setPrompt] = useState<{ title: string; require?: boolean; run: (text: string) => Promise<void> } | null>(
    null,
  );
  const [remarks, setRemarks] = useState('');
  const [dates, setDates] = useState({
    noticePeriodStartDate: detail.noticePeriodStartDate?.slice(0, 10) ?? '',
    noticePeriodDays: String(detail.noticePeriodDays ?? ''),
    lastWorkingDate: (detail.confirmedLastWorkingDate ?? detail.lastWorkingDate)?.slice(0, 10) ?? '',
  });
  const [preview, setPreview] = useState<{ title: string; html: string } | null>(null);

  const lettersOnly = focusStep === 'letters';
  const settlementOnly = focusStep === 'settlement';
  const focusedDesk = lettersOnly || settlementOnly;
  /** Raw backend / desk action key — drives panels and buttons. */
  const key = lettersOnly
    ? 'letters'
    : settlementOnly
      ? settlementFlowKey(detail)
      : detail.nextActionKey;
  const pipelineKey = toPipelineKey(key);
  const visibleSteps = lettersOnly
    ? PIPELINE_STEPS.filter((step) => step.key === 'documents')
    : settlementOnly
      ? SETTLEMENT_FLOW_STEPS
      : PIPELINE_STEPS;
  const activeIndex = lettersOnly
    ? 0
    : settlementOnly
      ? 0
      : visibleSteps.findIndex((step) => step.key === pipelineKey);
  const pct = lettersOnly || settlementOnly
    ? 100
    : activeIndex < 0
      ? 0
      : Math.round(
          ((activeIndex + (activeIndex >= visibleSteps.length - 1 ? 1 : 0.35)) / visibleSteps.length) * 100,
        );

  async function run(work: () => Promise<OffboardingDetail>, success = 'Updated.') {
    setBusy(true);
    try {
      const next = await work();
      notify.success(success);
      onChanged(next);
    } catch (error) {
      notify.error(error, 'Action failed');
    } finally {
      setBusy(false);
    }
  }

  async function sendExitDocuments(forceResend: boolean) {
    setBusy(true);
    try {
      const result = await offboardingApi.send(detail.id, {
        sendExperienceLetter: true,
        sendRelievingLetter: true,
        forceResend,
      });
      notify.success(result.summary);
      onChanged(result.detail);
    } catch (error) {
      notify.error(error, 'Could not send exit documents');
    } finally {
      setBusy(false);
    }
  }

  function ask(title: string, action: string, extra?: Record<string, unknown>, require = false) {
    setRemarks('');
    setPrompt({
      title,
      require,
      run: async (text) => {
        await run(() => offboardingApi.act(detail.id, action, { remarks: text || null, ...extra }));
        setPrompt(null);
      },
    });
  }

  const latest = (type: string) =>
    detail.documents.filter((doc) => doc.documentType === type && doc.documentStatus !== 'Revoked').at(-1);

  const flowChrome = (
    <>
      {!lettersOnly ? (
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
          </div>
      ) : null}
          <ol className="flex flex-wrap gap-1.5">
        {visibleSteps.map((step, index) => {
          const done = !lettersOnly && activeIndex >= 0 && index < activeIndex;
          const current = lettersOnly || index === activeIndex;
              return (
                <li
                  key={step.key}
                  className={`rounded-full px-2 py-0.5 text-xs ${
                    current
                      ? 'bg-primary text-primary-foreground'
                      : done
                        ? 'bg-muted text-foreground'
                        : 'text-muted-foreground'
                  }`}
                >
              {lettersOnly ? step.short : `${done ? '✓' : index + 1} ${step.short}`}
                </li>
              );
            })}
          </ol>
    </>
  );

  const wizardBody = (
        <>
          <div className={focusedDesk ? 'space-y-3' : 'rounded-lg border p-4'}>
            <p className="text-xs uppercase text-muted-foreground">
              {lettersOnly
                ? 'Exit document'
                : settlementOnly
                  ? 'Final settlement'
                  : activeIndex >= 0
                    ? `Step ${activeIndex + 1} of ${visibleSteps.length}`
                    : 'Status'}
            </p>
            <h2 className="mb-1 text-base font-semibold">
              {lettersOnly
                ? 'Exit document'
                : settlementOnly
                  ? 'Final settlement'
                  : pipelineStepTitle(pipelineKey, key, detail.nextAction)}
            </h2>
            <p className="mb-3 text-sm text-muted-foreground">
              {HINTS[key] ?? PIPELINE_HINTS[pipelineKey] ?? ''}
            </p>
            <div className="mb-4 grid gap-2 sm:grid-cols-3">
              <Stat label="Employee" value={detail.employeeName} />
              <Stat
                label="Confirmed LWD"
                value={dayLabel(detail.confirmedLastWorkingDate ?? detail.lastWorkingDate)}
              />
              <Stat label="Personal email" value={detail.personalEmail ?? '—'} />
              <Stat label="Open assets" value={String(detail.openAssetCount)} />
              <Stat label="Open exceptions" value={String(detail.openExceptionCount)} />
              <Stat label="F&F" value={detail.finalSettlementDocumentStatus} />
            </div>

            {key === 'hr' ? (
              <div className="mb-3 grid gap-3 sm:grid-cols-3">
                <Field label="Notice start">
                  <Input
                    type="date"
                    value={dates.noticePeriodStartDate}
                    onChange={(e) => setDates((c) => ({ ...c, noticePeriodStartDate: e.target.value }))}
                  />
                </Field>
                <Field label="Notice days">
                  <Input
                    type="number"
                    value={dates.noticePeriodDays}
                    onChange={(e) => setDates((c) => ({ ...c, noticePeriodDays: e.target.value }))}
                  />
                </Field>
                <Field label="Confirmed last working day">
                  <Input
                    type="date"
                    value={dates.lastWorkingDate}
                    onChange={(e) => setDates((c) => ({ ...c, lastWorkingDate: e.target.value }))}
                  />
                </Field>
              </div>
            ) : null}

            {key === 'handover' || key === 'clearance' ? (
              <WizardAssetHandoverPanel
                caseId={detail.id}
                onRefreshed={() => {
                  void offboardingApi
                    .get(detail.id)
                    .then(onChanged)
                    .catch(() => undefined);
                }}
              />
            ) : null}

            {key === 'interview' ? (
              <div className="mb-3 space-y-3">
                <div className="rounded-md border p-3 text-sm">
                  <p className="text-xs uppercase text-muted-foreground">Exit feedback</p>
                  <p className="font-medium">
                    {detail.exitInterviewCompleted ? 'Feedback completed' : 'Feedback pending'}
                  </p>
                  <p className="mt-1 text-muted-foreground">
                    Assign and collect the exit feedback form, then mark this step complete.
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                      <Button type="button" size="sm" variant="outline" asChild>
                      <Link to="/ops/offboarding/feedback-forms">Open feedback forms</Link>
                      </Button>
                    </div>
                  </div>
              </div>
            ) : null}

            {key === 'settlement' ? (
              <div className="mb-3 space-y-3">
                <SettlementShell
                  detail={detail}
                  onCaseChanged={onChanged}
                  canApprove={canApprove}
                />
              </div>
            ) : null}

            {key === 'deactivate' || key === 'complete' ? (
              <div className="mb-3 space-y-3">
                <ClosureReadinessPanel
                  detail={detail}
                  onCaseChanged={onChanged}
                  mode={key === 'complete' ? 'complete' : 'deactivate'}
                />
              </div>
            ) : null}

            {key === 'letters' || key === 'email' ? (
              <>
                {key === 'letters' ? (
                  <LetterChecklist detail={detail} latest={latest} className="mb-3" />
                ) : null}
                <LetterCards
                  detail={detail}
                  latest={latest}
                  showActions={key === 'letters'}
                  canApprove={canApprove}
                  onPreview={setPreview}
                  onGenerate={(type, createNewVersion) =>
                    void run(
                      () => offboardingApi.generate(detail.id, type, createNewVersion),
                      createNewVersion ? 'New letter version generated.' : 'Document generated.',
                    )
                  }
                  onSubmitApproval={(id) =>
                    void run(
                      () => offboardingApi.submitDocumentApproval(detail.id, id),
                      'Submitted for approval.',
                    )
                  }
                  onApprove={(id) =>
                    void run(() => offboardingApi.approveDocument(detail.id, id), 'Letter approved.')
                  }
                  onPublish={(id) => void run(() => offboardingApi.publish(detail.id, id), 'Published.')}
                />
              </>
            ) : null}

            {key === 'email' ? (
              <div className="mb-3 space-y-3">
                <div className="rounded-md border p-3 text-sm">
                  <p className="text-muted-foreground">Recipient (personal email only)</p>
                <p className="font-medium">{detail.personalEmail ?? '—'}</p>
                <p>{detail.personalEmailVerified ? 'Verified' : 'Not verified yet'}</p>
                </div>
                <ul className="overflow-hidden rounded-md border text-sm">
                  {(['EXPERIENCE_LETTER', 'RELIEVING_LETTER'] as const).map((type) => {
                    const doc = latest(type);
                    const label = type === 'EXPERIENCE_LETTER' ? 'Experience Certificate' : 'Relieving Letter';
                    return (
                      <li key={type} className="flex items-center justify-between gap-3 border-b px-3 py-2 last:border-b-0">
                        <span>
                          {label}
                          {doc?.documentVersion ? ` · v${doc.documentVersion}` : ''}
                        </span>
                        <StatusBadge
                          label={doc ? `${doc.documentStatus}${doc.emailStatus ? ` / ${doc.emailStatus}` : ''}` : 'Missing'}
                          tone={
                            doc?.documentStatus === 'Sent' || doc?.emailStatus === 'SENT'
                              ? 'success'
                              : doc?.documentStatus === 'Published'
                                ? 'info'
                                : 'warning'
                          }
                        />
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}

            <div className="mt-4 flex flex-wrap justify-between gap-2 border-t pt-3">
              <div className="flex flex-wrap gap-2">
                {!focusedDesk && !['Completed', 'Cancelled', 'Withdrawn', 'Rejected', 'OnHold'].includes(detail.status) ? (
                  <Button type="button" size="sm" variant="outline" onClick={() => ask('Put on hold', 'hold')}>
                    Hold
                  </Button>
                ) : null}
                {!focusedDesk && !['Completed', 'Cancelled', 'Withdrawn'].includes(detail.status) ? (
                  <Button type="button" size="sm" variant="outline" onClick={() => ask('Cancel case', 'cancel')}>
                    Cancel
                  </Button>
                ) : null}
                {!focusedDesk && ['Completed', 'Cancelled'].includes(detail.status) ? (
                  <Button type="button" size="sm" variant="outline" onClick={() => ask('Reopen', 'reopen')}>
                    Reopen
                  </Button>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-2">
                {key === 'submit' ? (
                  <Button type="button" size="sm" onClick={() => ask('Submit application', 'submit')}>
                    Submit application
                  </Button>
                ) : null}
                {key === 'manager' ? (
                  <>
                    <Button type="button" size="sm" onClick={() => ask('Approve (Manager)', 'manager-acknowledge')}>
                      Approve (Manager)
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => ask('Reject', 'manager-reject')}>
                      Reject
                    </Button>
                  </>
                ) : null}
                {key === 'hr' ? (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() =>
                        void run(
                          () =>
                            offboardingApi.act(detail.id, 'confirm-dates', {
                              noticePeriodStartDate: dates.noticePeriodStartDate || null,
                              noticePeriodDays: dates.noticePeriodDays ? Number(dates.noticePeriodDays) : null,
                              lastWorkingDate: dates.lastWorkingDate || null,
                            }),
                          'Dates saved.',
                        )
                      }
                    >
                      Save dates
                    </Button>
                    <Button type="button" size="sm" onClick={() => ask('HR Approve', 'approve')}>
                      HR Approve
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => ask('Reject', 'reject')}>
                      Reject
                    </Button>
                  </>
                ) : null}
                {key === 'startExit' ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => void run(() => offboardingApi.act(detail.id, 'start-exit-process'), 'Exit process started.')}
                  >
                    Start exit process
                  </Button>
                ) : null}
                {key === 'handover' || key === 'clearance' ? (
                  <Button type="button" size="sm" variant="outline" asChild>
                    <Link to={`/ops/offboarding/asset-handover?caseId=${encodeURIComponent(detail.id)}`}>
                      Open asset handover desk
                    </Link>
                      </Button>
                    ) : null}
                {key === 'interview' ? (
                  <>
                    <Button type="button" size="sm" variant="outline" asChild>
                      <Link to="/ops/offboarding/feedback-forms">Open feedback forms</Link>
                        </Button>
                    <Button type="button" size="sm" onClick={() => ask('Complete exit feedback', 'exit-interview')}>
                      Mark feedback complete
                        </Button>
                      </>
                    ) : null}
                {key === 'settlement' && detail.status !== 'SettlementInProgress' ? (
                      <Button type="button" size="sm" variant="outline" onClick={() => ask('Mark settlement in progress', 'start-settlement')}>
                        Mark settlement in progress
                      </Button>
                ) : null}
                {key === 'letters' ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => void run(() => offboardingApi.generateAll(detail.id), 'Exit documents generated.')}
                  >
                    Generate all exit documents
                  </Button>
                ) : null}
                {key === 'email' ? (
                  <>
                    {!detail.personalEmailVerified ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() => void run(() => offboardingApi.verifyEmail(detail.id), 'Personal email verified.')}
                      >
                        Verify personal email
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      size="sm"
                      disabled={busy}
                      onClick={() => void sendExitDocuments(false)}
                    >
                      {busy ? 'Sending…' : 'Send exit documents'}
                    </Button>
                    {(latest('RELIEVING_LETTER')?.documentStatus === 'Sent'
                      || latest('EXPERIENCE_LETTER')?.documentStatus === 'Sent'
                      || latest('RELIEVING_LETTER')?.emailStatus === 'FAILED'
                      || latest('EXPERIENCE_LETTER')?.emailStatus === 'FAILED') ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() => void sendExitDocuments(true)}
                      >
                        Resend
                  </Button>
                ) : null}
                  </>
                ) : null}
                {/* Deactivate / complete actions live in ClosureReadinessPanel with server readiness checks. */}
                {key === 'hold' ? (
                  <Button type="button" size="sm" onClick={() => ask('Resume case', 'resume')}>
                    Resume
                  </Button>
                ) : null}
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => void run(() => offboardingApi.get(detail.id), 'Status refreshed.')}
                >
                  Refresh
                </Button>
              </div>
            </div>
          </div>
          <details className="text-sm">
            <summary className="cursor-pointer font-medium">History</summary>
            {detail.history.length === 0 ? (
              <p className="text-muted-foreground">No history yet.</p>
            ) : (
              detail.history.map((item) => (
                <div key={item.id} className="border-b py-2">
                  <p className="font-medium">{item.action}</p>
                  <p className="text-muted-foreground">
                    {dayLabel(item.createdDate)} {item.remarks ?? ''}
                  </p>
                </div>
              ))
            )}
          </details>
        </>
  );

  const closeFooter = (
            <Button type="button" variant="outline" onClick={onClose}>
              Close
            </Button>
  );

  return (
    <>
      <CompactFormSheet
        open
        onOpenChange={(open) => !open && onClose()}
        title={`${detail.caseNumber} — ${detail.employeeName}`}
        description={`${detail.separationType} · ${detail.departmentName ?? '—'} · ${detail.designationName ?? '—'}`}
        width="2xl"
        className="sm:max-w-3xl"
        summary={
          <CompactSummaryCard
            icon={<Wallet className="size-5" />}
            title={detail.employeeName}
            subtitle={`${detail.employeeCode} · ${detail.status}`}
          />
        }
        footer={closeFooter}
      >
        {busy ? <LoadingState variant="rows" rows={1} /> : null}
        {flowChrome}
        {wizardBody}
      </CompactFormSheet>

      <Dialog open={Boolean(prompt)} onOpenChange={(open) => !open && setPrompt(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{prompt?.title}</DialogTitle>
          </DialogHeader>
          <Textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={3} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setPrompt(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={prompt?.require && !remarks.trim()}
              onClick={() => void prompt?.run(remarks)}
            >
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(preview)} onOpenChange={(open) => !open && setPreview(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{preview?.title}</DialogTitle>
          </DialogHeader>
          {preview ? <div dangerouslySetInnerHTML={{ __html: preview.html }} /> : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border/70 bg-muted/40 px-3 py-2">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="text-sm font-semibold tabular-nums text-foreground">{value}</p>
    </div>
  );
}

function LetterChecklist({
  detail,
  latest,
  className,
}: {
  detail: OffboardingDetail;
  latest: (type: string) => OffboardingDocument | undefined;
  className?: string;
}) {
  const items = [
    {
      label: 'Manager / HR approved',
      ready: !/pending|submitted|draft|clarification/i.test(detail.status),
    },
    {
      label: 'Assets cleared',
      ready: detail.openAssetCount === 0,
      hint: detail.openAssetCount > 0 ? `${detail.openAssetCount} open` : undefined,
    },
    {
      label: 'Exceptions closed',
      ready: detail.openExceptionCount === 0,
      hint: detail.openExceptionCount > 0 ? `${detail.openExceptionCount} open` : undefined,
    },
    {
      label: 'Relieving letter',
      ready: Boolean(latest('RELIEVING_LETTER')),
      hint: latest('RELIEVING_LETTER')?.documentStatus,
    },
    {
      label: 'Experience letter',
      ready: Boolean(latest('EXPERIENCE_LETTER')),
      hint: latest('EXPERIENCE_LETTER')?.documentStatus,
    },
  ];
  return (
    <div className={className}>
      <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        Relieving checklist
      </p>
      <ul className="overflow-hidden rounded-lg border text-sm">
        {items.map((item) => (
          <li
            key={item.label}
            className="flex items-center justify-between gap-3 border-b px-3 py-2.5 last:border-b-0"
          >
            <span className="font-medium">{item.label}</span>
            <StatusBadge
              label={item.hint ?? (item.ready ? 'Ready' : 'Pending')}
              tone={item.ready ? 'success' : 'warning'}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

function settlementTone(status?: string) {
  if (!status) return 'warning' as const;
  if (/approved|paid|completed|exceptionapproved/i.test(status)) return 'success' as const;
  if (/pending|uploaded|calculated/i.test(status)) return 'info' as const;
  if (/reject|hold/i.test(status)) return 'danger' as const;
  return 'warning' as const;
}

function money(value: number) {
  return Number(value || 0).toFixed(2);
}

function ClosureReadinessPanel({
  detail,
  onCaseChanged,
  mode,
}: {
  detail: OffboardingDetail;
  onCaseChanged: (detail: OffboardingDetail) => void;
  mode: 'deactivate' | 'complete';
}) {
  const [readiness, setReadiness] = useState<DeactivationReadiness | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<'deactivate' | 'complete' | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setReadiness(await offboardingApi.getDeactivationReadiness(detail.id));
    } catch (err) {
      setReadiness(null);
      setError('Could not load deactivation readiness.');
      notify.error(err, 'Could not load deactivation readiness');
    } finally {
      setLoading(false);
    }
  }, [detail.id]);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function withBusy(work: () => Promise<void>, success: string) {
    setBusy(true);
    try {
      await work();
      notify.success(success);
      await reload();
      onCaseChanged(await offboardingApi.get(detail.id));
    } catch (err) {
      notify.error(err, 'Action failed');
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <LoadingState label="Loading deactivation readiness…" />;
  if (!readiness) {
    return (
      <div className="space-y-2 rounded-lg border px-3 py-3 text-sm">
        <p className="text-muted-foreground">{error ?? 'Readiness unavailable.'}</p>
        <Button type="button" size="sm" variant="outline" onClick={() => void reload()}>
          Retry
        </Button>
      </div>
    );
  }

  const blockers = mode === 'complete' ? readiness.completionBlockers : readiness.deactivationBlockers;
  const checklist = [
    { label: 'Confirmed LWD', ok: Boolean(readiness.confirmedLastWorkingDate), detail: readiness.confirmedLastWorkingDate?.slice(0, 10) ?? 'Missing' },
    { label: 'Work handover', ok: /^confirmed$/i.test(readiness.handoverStatus), detail: readiness.handoverStatus },
    { label: 'Assets / clearance', ok: readiness.assetsSatisfied, detail: `${readiness.openAssetCount} open asset(s)` },
    { label: 'Exit feedback', ok: readiness.feedbackSatisfied, detail: readiness.feedbackFormAssigned ? (readiness.feedbackFinalized ? 'Finalized' : 'Assigned, not finalized') : readiness.exitInterviewCompleted ? 'Interview complete' : 'Incomplete' },
    { label: 'Final settlement', ok: readiness.settlementSatisfied, detail: readiness.settlementStatus ?? 'None' },
    { label: 'Exit documents', ok: readiness.lettersPublished && readiness.relievingLetterGenerated && readiness.experienceLetterGenerated, detail: readiness.lettersPublished ? 'Published' : 'Not published' },
    { label: 'Personal email / send', ok: readiness.personalEmailVerified && readiness.lettersSent, detail: readiness.lettersSent ? 'Sent' : 'Pending' },
    { label: 'Account deactivated', ok: readiness.accountDeactivationSatisfied, detail: readiness.accountDeactivated ? 'Deactivated' : 'Active' },
  ];

  return (
    <div className="space-y-3 rounded-lg border text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-3 py-2">
        <span className="font-medium">Account Deactivation &amp; Closure</span>
        <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void reload()}>
          Refresh readiness
        </Button>
      </div>
      <div className="grid gap-2 px-3 py-2 sm:grid-cols-2">
        <p>
          <span className="text-muted-foreground">Employee: </span>
          {readiness.employeeName} ({readiness.employeeCode})
        </p>
        <p>
          <span className="text-muted-foreground">Case: </span>
          {readiness.caseStatus}
        </p>
        <p>
          <span className="text-muted-foreground">Employee record active: </span>
          {readiness.employeeIsActive ? 'Yes' : 'No'}
        </p>
        <p>
          <span className="text-muted-foreground">Login account active: </span>
          {readiness.userAccountActive ? `Yes (${readiness.linkedUserCount})` : `No (${readiness.linkedUserCount} linked)`}
        </p>
        {readiness.accountDeactivatedDate ? (
          <p className="sm:col-span-2 text-xs text-muted-foreground">
            Deactivated at {String(readiness.accountDeactivatedDate).replace('T', ' ').slice(0, 19)}
          </p>
        ) : null}
      </div>
      <ul className="divide-y border-t text-xs">
        {checklist.map((item) => (
          <li key={item.label} className="flex items-center justify-between gap-2 px-3 py-1.5">
            <span>{item.label}</span>
            <span className={item.ok ? 'text-success' : 'text-warning'}>
              {item.ok ? 'Ready' : 'Blocked'} · {item.detail}
            </span>
          </li>
        ))}
      </ul>
      {blockers.length > 0 ? (
        <ul className="space-y-1 border-t bg-warning/10 px-3 py-2 text-xs text-warning">
          {blockers.map((item) => (
            <li key={`${item.code}-${item.message}`}>{item.message}</li>
          ))}
        </ul>
      ) : (
        <p className="border-t px-3 py-2 text-xs text-muted-foreground">No outstanding blockers for this step.</p>
      )}
      {!readiness.personalEmailVerified || !readiness.lettersSent ? (
        <div className="flex flex-wrap gap-2 border-t px-3 py-2">
          <p className="w-full text-xs text-muted-foreground">
            Letters stay downloadable under employee <span className="font-medium">My Exit Documents</span>.
            Verify personal email and send so copies also go to that inbox.
          </p>
          {!readiness.personalEmailVerified ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy || !detail.personalEmail}
              onClick={() =>
                void withBusy(async () => {
                  await offboardingApi.verifyEmail(detail.id);
                }, 'Personal email verified.')
              }
            >
              Verify personal email
            </Button>
          ) : null}
          {readiness.lettersPublished && !readiness.lettersSent ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy || !readiness.personalEmailVerified}
              onClick={() =>
                void withBusy(async () => {
                  await offboardingApi.send(detail.id, {
                    sendExperienceLetter: true,
                    sendRelievingLetter: true,
                    forceResend: false,
                  });
                }, 'Exit letters emailed to personal address.')
              }
            >
              Send letters to personal email
            </Button>
          ) : null}
        </div>
      ) : null}
      {(readiness.approvedExceptions?.length ?? 0) > 0 ? (
        <div className="border-t px-3 py-2 text-xs">
          <p className="font-medium">Approved exceptions</p>
          <ul className="mt-1 divide-y">
            {readiness.approvedExceptions.map((item) => (
              <li key={item.id} className="py-1">
                {item.category}: {item.reason}
                {item.resolution ? ` — ${item.resolution}` : ''}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <p className="border-t px-3 py-2 text-xs text-muted-foreground">{readiness.sessionRevocationNote}</p>
      <div className="flex flex-wrap gap-2 border-t px-3 py-3">
        {mode === 'deactivate' ? (
          <Button
            type="button"
            size="sm"
            disabled={busy || !readiness.canDeactivate || readiness.accountDeactivated}
            onClick={() => setConfirmAction('deactivate')}
          >
            Deactivate employee account
          </Button>
        ) : null}
        {mode === 'complete' || readiness.accountDeactivated || readiness.canComplete ? (
          <Button
            type="button"
            size="sm"
            variant={mode === 'complete' ? 'default' : 'outline'}
            disabled={busy || !readiness.canComplete || detail.status === 'Completed'}
            onClick={() => setConfirmAction('complete')}
          >
            Complete offboarding
          </Button>
        ) : null}
        {detail.status === 'Completed' ? (
          <StatusBadge label="Completed" tone="success" />
        ) : readiness.accountDeactivated ? (
          <StatusBadge label="Account deactivated" tone="success" />
        ) : null}
      </div>

      <ConfirmDialog
        open={confirmAction !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmAction(null);
        }}
        title={confirmAction === 'deactivate' ? 'Deactivate account?' : 'Complete offboarding?'}
        description={
          confirmAction === 'deactivate'
            ? `Deactivate login for ${readiness.employeeName}? Historical payroll, attendance, leave and documents stay intact. Active sessions will be revoked.`
            : 'Complete this offboarding case? This cannot be undone without reopen.'
        }
        confirmLabel={confirmAction === 'deactivate' ? 'Deactivate' : 'Complete'}
        destructive={confirmAction === 'deactivate'}
        onConfirm={async () => {
          const action = confirmAction;
          setBusy(true);
          try {
            if (action === 'deactivate') {
              await offboardingApi.deactivateAccount(detail.id, 'Phase 7 account deactivation');
              notify.success('Employee account deactivated.');
            } else {
              await offboardingApi.completeOffboarding(detail.id, 'Phase 7 offboarding closure');
              notify.success('Offboarding completed.');
            }
            await reload();
            onCaseChanged(await offboardingApi.get(detail.id));
          } catch (err) {
            notify.error(err, 'Action failed');
            throw err;
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}

function SettlementCalculationPanel({
  calc,
  canEdit,
  busy,
  onExclude,
}: {
  calc: SettlementCalculation;
  canEdit?: boolean;
  busy?: boolean;
  onExclude?: (sourceId: string, reason: string) => void;
}) {
  return (
    <div className="overflow-hidden rounded-lg border text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-3 py-2">
        <span className="font-medium">Payroll &amp; recovery calculation</span>
        <span className="text-xs text-muted-foreground">
          {calc.engine ?? 'SalaryCalculationEngine'}
          {calc.pendingSalaryManuallyAdjusted ? ' · pending_salary adjusted manually' : ''}
        </span>
      </div>
      <div className="grid gap-2 px-3 py-3 sm:grid-cols-2">
        <p>
          <span className="text-muted-foreground">Period: </span>
          {String(calc.periodStart).slice(0, 10)} → {String(calc.periodEnd).slice(0, 10)}
        </p>
        <p>
          <span className="text-muted-foreground">Confirmed LWD: </span>
          {String(calc.confirmedLwd).slice(0, 10)}
        </p>
        <p>
          <span className="text-muted-foreground">Join date: </span>
          {String(calc.joinDate).slice(0, 10)}
        </p>
        <p>
          <span className="text-muted-foreground">Paid through: </span>
          {calc.paidThroughDate ? String(calc.paidThroughDate).slice(0, 10) : 'Not available'}
        </p>
        <p className="sm:col-span-2 text-xs text-muted-foreground">{calc.periodBasisNote}</p>
        <p>
          <span className="text-muted-foreground">Salary structure: </span>
          {calc.salaryStructureName ?? '—'}
        </p>
        <p>
          <span className="text-muted-foreground">Master / gross basis: </span>
          {money(calc.masterSalary)}
        </p>
        <p>
          <span className="text-muted-foreground">Attendance: </span>
          {calc.attendance.daysWorked}/{calc.attendance.workingDays} days worked
          {` · ${calc.attendance.attendanceRowCount} rows`}
        </p>
        <p>
          <span className="text-muted-foreground">Calculated: </span>
          {calc.calculatedByDisplayName ?? 'User'} · {String(calc.calculatedAt).replace('T', ' ').slice(0, 19)}
        </p>
      </div>
      <div className="grid gap-1 border-t px-3 py-3 sm:grid-cols-4">
        <div>
          <p className="text-xs text-muted-foreground">Payroll gross (pending_salary)</p>
          <p className="font-semibold tabular-nums text-primary">{money(calc.pendingSalaryAmount)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Engine deductions</p>
          <p className="font-semibold tabular-nums">{money(calc.totalDeductions)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Engine net</p>
          <p className="font-semibold tabular-nums">{money(calc.netPay)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Manual lines locked</p>
          <p className="font-semibold tabular-nums">{(calc.manualLineKeys ?? []).length}</p>
        </div>
      </div>
      {(calc.warnings?.length ?? 0) > 0 ? (
        <ul className="space-y-1 border-t bg-warning/10 px-3 py-2 text-xs text-warning">
          {calc.warnings!.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      ) : null}
      {(calc.leaveEncashments?.length ?? 0) > 0 ? (
        <div className="border-t">
          <div className="px-3 py-2 font-medium">Leave encashment</div>
          <ul className="divide-y text-xs">
            {calc.leaveEncashments!.map((item) => (
              <li key={`${item.leaveTypeCode}-${item.leaveTypeId}`} className="space-y-1 px-3 py-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">
                    {item.leaveTypeName} ({item.leaveTypeCode})
                  </span>
                  <StatusBadge
                    label={item.eligibility}
                    tone={
                      item.eligibility === 'Eligible'
                        ? 'success'
                        : item.eligibility === 'Excluded' || item.eligibility === 'AlreadyPaid'
                          ? 'neutral'
                          : 'warning'
                    }
                  />
                </div>
                <p className="text-muted-foreground">
                  Balance {item.balanceDays} · Prior encash {item.alreadyEncachedDays} · Eligible{' '}
                  {item.eligibleDays} · Encashable {item.encashableDays}
                </p>
                <p className="text-muted-foreground">
                  Basis {item.salaryBasis ?? '—'}
                  {item.dayDivisor != null ? ` / ${item.dayDivisor}` : ''}
                  {item.dailyRate != null ? ` · Daily ${money(item.dailyRate)}` : ''}
                </p>
                <p>{item.formula}</p>
                <p>{item.explanation}</p>
                <p className="tabular-nums font-medium">
                  {item.eligibility === 'Eligible' ? money(item.amount) : 'Amount pending HR review — not finalized'}
                </p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {(calc.statutoryItems?.length ?? 0) > 0 ? (
        <div className="border-t">
          <div className="px-3 py-2 font-medium">Statutory (from payroll engine)</div>
          <ul className="divide-y text-xs">
            {calc.statutoryItems!.map((item) => (
              <li key={`${item.code}-${item.name}`} className="space-y-1 px-3 py-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">
                    {item.name} ({item.code})
                    {item.isEmployeeDeduction ? '' : ' · employer / non-employee'}
                  </span>
                  <StatusBadge
                    label={item.eligibility}
                    tone={
                      item.eligibility === 'Eligible'
                        ? 'success'
                        : item.eligibility === 'Excluded'
                          ? 'neutral'
                          : 'warning'
                    }
                  />
                </div>
                <p>{item.explanation}</p>
                <p className="tabular-nums">
                  Source: SalaryCalculationEngine · {money(item.amount)}
                  {item.isEmployeeDeduction && item.eligibility === 'Eligible'
                    ? ' · mapped to statutory_deduction'
                    : ' · not deducted from employee settlement'}
                </p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {(calc.recoveries?.length ?? 0) > 0 ? (
        <div className="border-t">
          <div className="px-3 py-2 font-medium">Recovery &amp; adjustment sources</div>
          <ul className="divide-y text-xs">
            {calc.recoveries!.map((item) => (
              <li key={`${item.sourceType}-${item.sourceId}`} className="space-y-1 px-3 py-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">
                    {item.category} · {item.lineKey} ({item.kind})
                  </span>
                  <StatusBadge
                    label={item.eligibility}
                    tone={
                      item.eligibility === 'Eligible'
                        ? 'success'
                        : item.eligibility === 'Excluded' || item.eligibility === 'AlreadyPaid'
                          ? 'neutral'
                          : 'warning'
                    }
                  />
                </div>
                <p className="text-muted-foreground">{item.reference}</p>
                <p>{item.explanation}</p>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="tabular-nums">
                    Suggested {money(item.suggestedAmount)} · Applied {money(item.appliedAmount)}
                    {item.manuallyAdjusted ? ' · manual' : ''}
                  </span>
                  {canEdit && item.eligibility !== 'Excluded' && item.eligibility !== 'AlreadyPaid' && onExclude ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => {
                        const reason = window.prompt('Reason to exclude this recovery source');
                        if (!reason?.trim()) return;
                        onExclude(item.sourceId, reason.trim());
                      }}
                    >
                      Exclude
                    </Button>
                  ) : null}
                </div>
                {item.exclusionReason ? (
                  <p className="text-muted-foreground">Excluded: {item.exclusionReason}</p>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {(calc.earningsBreakdown?.length ?? 0) > 0 ? (
        <details className="border-t">
          <summary className="cursor-pointer px-3 py-2 font-medium">Payroll earnings breakdown</summary>
          <ul className="divide-y text-xs">
            {calc.earningsBreakdown.map((item) => (
              <li key={item.code} className="flex justify-between gap-2 px-3 py-1.5">
                <span>
                  {item.name} <span className="text-muted-foreground">({item.code})</span>
                </span>
                <span className="tabular-nums">{money(item.amount)}</span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}

const PAYMENT_MODES = ['BankTransfer', 'NEFT', 'RTGS', 'IMPS', 'Cheque', 'Other'] as const;

function SettlementShell({
  detail,
  onCaseChanged,
  canApprove: _canApprove = true,
}: {
  detail: OffboardingDetail;
  onCaseChanged: (detail: OffboardingDetail) => void;
  canApprove?: boolean;
}) {
  void _canApprove;
  const [settlement, setSettlement] = useState<OffboardingSettlement | null>(null);
  const [lines, setLines] = useState<SettlementLine[]>([]);
  const [remarks, setRemarks] = useState('');
  const [paymentReference, setPaymentReference] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectRemarks, setRejectRemarks] = useState('');
  const [payOpen, setPayOpen] = useState(false);
  const [payMode, setPayMode] = useState<string>('NEFT');
  const [payDate, setPayDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [payRef, setPayRef] = useState('');
  const [payRemarks, setPayRemarks] = useState('');
  const [payConfirmZero, setPayConfirmZero] = useState(false);
  const [payEvidence, setPayEvidence] = useState<File | null>(null);
  const [payConfirmOpen, setPayConfirmOpen] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      // GET settlement only — draft is created server-side. Do not chain start-settlement here
      // (that was racing the hung API and doubling latency on every open).
      const data = await offboardingApi.getSettlement(detail.id);
      setSettlement(data);
      setLines(data.lines?.length ? data.lines.map((line) => ({ ...line })) : []);
      setRemarks(data.remarks ?? '');
      setPaymentReference(data.paymentReference ?? '');
    } catch (error) {
      setSettlement(null);
      setLoadError('Settlement could not be loaded. Confirm API on :5112 is healthy, then retry.');
      notify.error(error, 'Could not load settlement');
    } finally {
      setLoading(false);
    }
  }, [detail.id]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const earnings = lines.filter((line) => line.kind === 'EARNING').reduce((sum, line) => sum + Number(line.amount || 0), 0);
  const deductions = lines.filter((line) => line.kind === 'DEDUCTION').reduce((sum, line) => sum + Number(line.amount || 0), 0);
  const net = earnings - deductions;

  async function withBusy(work: () => Promise<void>, success: string) {
    setBusy(true);
    try {
      await work();
      notify.success(success);
      await reload();
      try {
        onCaseChanged(await offboardingApi.get(detail.id));
      } catch {
        /* settlement APIs already updated; detail refresh is best-effort */
      }
    } catch (error) {
      notify.error(error, 'Settlement action failed');
    } finally {
      setBusy(false);
    }
  }

  function updateLine(index: number, patch: Partial<SettlementLine>) {
    setLines((prev) => prev.map((line, i) => (i === index ? { ...line, ...patch } : line)));
  }

  function addLine(kind: 'EARNING' | 'DEDUCTION') {
    setLines((prev) => [
      ...prev,
      {
        key: `manual_${Date.now().toString(36)}`,
        label: kind === 'EARNING' ? 'Manual earning' : 'Manual deduction',
        kind,
        amount: 0,
      },
    ]);
  }

  function removeLine(index: number) {
    setLines((prev) => prev.filter((_, i) => i !== index));
  }

  function applySettlement(data: OffboardingSettlement) {
    setSettlement(data);
    setLines(data.lines?.length ? data.lines.map((line) => ({ ...line })) : []);
    setRemarks(data.remarks ?? '');
    setPaymentReference(data.paymentReference ?? '');
  }

  if (loading) return <LoadingState label="Loading settlement…" />;
  if (!settlement) {
    return (
      <div className="space-y-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm">
        <p>{loadError ?? 'Settlement could not be loaded.'}</p>
        <p className="text-xs text-muted-foreground">
          Confirm the API is running on port 5112, then retry. After load succeeds, use Calculate from Payroll.
        </p>
        <Button type="button" size="sm" variant="outline" onClick={() => void reload()}>
          Retry load
        </Button>
      </div>
    );
  }

  const calc = settlement.calculation;
  const lwd = settlement.confirmedLastWorkingDate ?? detail.confirmedLastWorkingDate;

  return (
    <div className="space-y-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2">
        <div>
          <p className="font-medium">Full &amp; final settlement</p>
          <p className="text-xs text-muted-foreground">
            Open assets: {detail.openAssetCount}
            {lwd ? ` · Confirmed LWD ${String(lwd).slice(0, 10)}` : ' · Confirmed LWD missing'}
            {settlement.uanMasked || settlement.uan ? ` · UAN ${settlement.uanMasked ?? settlement.uan}` : ''}
            {settlement.panMasked || settlement.pan ? ` · PAN ${settlement.panMasked ?? settlement.pan}` : ''}
          </p>
        </div>
        <StatusBadge label={settlement.status} tone={settlementTone(settlement.status)} />
      </div>

      <p className="rounded-md border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
        Settlement status: <span className="font-medium text-foreground">{settlement.status}</span>
        {/pending/i.test(settlement.status)
          ? ' · Waiting for approval (HR Admin / Super Admin / Finance can approve).'
          : null}
        {/^approved$/i.test(settlement.status)
          ? ' · Next: Record payment, then deactivate account.'
          : null}
        {/^paid$/i.test(settlement.status)
          ? ' · Next: Complete settlement (if shown), then deactivate account.'
          : null}
        {/^calculated|draft$/i.test(settlement.status)
          ? ' · Next: Submit for approval.'
          : null}
      </p>

      {!lwd ? (
        <p className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-warning">
          Confirm the last working date on the case before calculating pending salary from payroll.
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {settlement.canCalculate ? (
          <Button
            type="button"
            size="sm"
            disabled={busy || !lwd}
            onClick={() =>
              void withBusy(async () => {
                const data = await offboardingApi.calculateSettlement(detail.id);
                applySettlement(data);
              }, 'Settlement calculated (payroll, leave encashment, statutory).')
            }
          >
            Calculate from Payroll
          </Button>
        ) : null}
      </div>

      {calc ? (
        <SettlementCalculationPanel
          calc={calc}
          canEdit={settlement.canEdit}
          busy={busy}
          onExclude={(sourceId, reason) =>
            void withBusy(async () => {
              await offboardingApi.saveSettlement(detail.id, {
                paymentReference: paymentReference || null,
                remarks: remarks || null,
                lines,
                recoveryExclusions: [{ sourceId, reason }],
              });
            }, 'Recovery source excluded.')
          }
        />
      ) : null}

      <div className="overflow-hidden rounded-lg border">
        <div className="flex items-center justify-between border-b bg-muted/40 px-3 py-2">
          <span className="font-medium">Line items</span>
          {settlement.canEdit ? (
            <div className="flex gap-2">
              <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => addLine('EARNING')}>
                Add earning
              </Button>
              <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => addLine('DEDUCTION')}>
                Add deduction
              </Button>
            </div>
          ) : null}
        </div>
      <ul className="divide-y">
          {lines.map((line, index) => (
            <li key={`${line.key}-${index}`} className="grid gap-2 px-3 py-2.5 sm:grid-cols-[1fr_7rem_6rem_auto] sm:items-center">
              {settlement.canEdit ? (
                <>
                  <Input
                    value={line.label}
                    disabled={busy}
                    onChange={(e) => updateLine(index, { label: e.target.value })}
                  />
                  <select
                    className="h-9 rounded-md border bg-background px-2 text-sm"
                    value={line.kind === 'DEDUCTION' ? 'DEDUCTION' : 'EARNING'}
                    disabled={busy}
                    onChange={(e) => updateLine(index, { kind: e.target.value as 'EARNING' | 'DEDUCTION' })}
                  >
                    <option value="EARNING">Earning</option>
                    <option value="DEDUCTION">Deduction</option>
                  </select>
                  <Input
                    type="number"
                    step="0.01"
                    value={line.amount}
                    disabled={busy}
                    onChange={(e) => updateLine(index, { amount: Number(e.target.value) || 0 })}
                  />
                  <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => removeLine(index)}>
                    Remove
                  </Button>
                </>
              ) : (
                <>
                  <span>{line.label}</span>
                  <span className="text-muted-foreground">{line.kind}</span>
                  <span className="font-medium tabular-nums text-right">{Number(line.amount).toFixed(2)}</span>
                  <span />
                </>
              )}
          </li>
        ))}
      </ul>
        <div className="grid gap-1 border-t bg-primary/5 px-3 py-3 sm:grid-cols-3">
          <div className="flex justify-between gap-2 sm:block">
            <p className="text-xs text-muted-foreground">Earnings</p>
            <p className="font-semibold tabular-nums">{earnings.toFixed(2)}</p>
      </div>
          <div className="flex justify-between gap-2 sm:block">
            <p className="text-xs text-muted-foreground">Deductions</p>
            <p className="font-semibold tabular-nums">{deductions.toFixed(2)}</p>
          </div>
          <div className="flex justify-between gap-2 sm:block">
            <p className="text-xs text-muted-foreground">Net payable</p>
            <p className="font-semibold tabular-nums text-primary">{net.toFixed(2)}</p>
          </div>
        </div>
      </div>

      {settlement.canEdit ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Payment reference">
            <Input value={paymentReference} disabled={busy} onChange={(e) => setPaymentReference(e.target.value)} />
          </Field>
          <Field label="Remarks">
            <Input value={remarks} disabled={busy} onChange={(e) => setRemarks(e.target.value)} />
          </Field>
        </div>
      ) : settlement.remarks || settlement.paymentReference ? (
        <div className="rounded-lg border px-3 py-2 text-muted-foreground">
          {settlement.paymentReference ? <p>Payment ref: {settlement.paymentReference}</p> : null}
          {settlement.remarks ? <p>Remarks: {settlement.remarks}</p> : null}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {settlement.canEdit ? (
          <Button
            type="button"
            size="sm"
            disabled={busy}
            onClick={() =>
              void withBusy(
                async () => {
                  await offboardingApi.saveSettlement(detail.id, {
                    paymentReference: paymentReference || null,
                    remarks: remarks || null,
                    lines,
                  });
                },
                'Settlement saved.',
              )
            }
          >
            Save lines
          </Button>
        ) : null}
        {settlement.canSubmit ? (
          <Button
            type="button"
            size="sm"
            disabled={busy}
            onClick={() =>
              void withBusy(async () => {
                await offboardingApi.submitSettlement(detail.id, remarks || undefined);
              }, 'Submitted for finance approval.')
            }
          >
            Submit for approval
          </Button>
        ) : null}
        {settlement.canApprove ? (
          <Button
            type="button"
            size="sm"
            disabled={busy}
            onClick={() =>
              void withBusy(async () => {
                await offboardingApi.approveSettlement(detail.id, remarks || undefined);
              }, 'Settlement approved.')
            }
          >
            Approve
          </Button>
        ) : null}
        {settlement.canReject ? (
          <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => setRejectOpen(true)}>
            Reject
          </Button>
        ) : null}
        {settlement.canMarkPaid ? (
          <Button type="button" size="sm" disabled={busy} onClick={() => setPayOpen(true)}>
            Record payment
          </Button>
        ) : null}
        {settlement.canCompleteSettlement ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() =>
              void withBusy(async () => {
                const data = await offboardingApi.completeSettlement(detail.id, remarks || undefined);
                applySettlement(data);
              }, 'Settlement completed.')
            }
          >
            Mark completed
          </Button>
        ) : null}
        {settlement.canEdit ? (
          <label className="inline-flex">
            <input
              type="file"
              className="hidden"
              accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,application/pdf,image/*"
              disabled={busy}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                void withBusy(async () => {
                  await offboardingApi.uploadSettlement(detail.id, file);
                }, 'Confirmation document uploaded.');
              }}
            />
            <Button type="button" size="sm" variant="outline" disabled={busy} asChild>
              <span>Upload confirmation</span>
            </Button>
          </label>
        ) : null}
      </div>

      {settlement.payment && (settlement.payment.paidAt || settlement.payment.isNegativeHold || /paid|completed|onhold/i.test(settlement.status)) ? (
        <div className="rounded-lg border px-3 py-3 text-sm">
          <p className="font-medium">Payment record</p>
          <p className="text-xs text-muted-foreground">
            HRMS payment recording only — not a bank transfer confirmation.
          </p>
          <div className="mt-2 grid gap-1 sm:grid-cols-2">
            <p>
              <span className="text-muted-foreground">Approved net: </span>
              {money(settlement.payment.approvedNetAmount)}
            </p>
            <p>
              <span className="text-muted-foreground">Paid amount: </span>
              {settlement.payment.paidAmount != null ? money(settlement.payment.paidAmount) : '—'}
            </p>
            <p>
              <span className="text-muted-foreground">Date / mode: </span>
              {settlement.payment.paymentDate ? String(settlement.payment.paymentDate).slice(0, 10) : '—'}
              {settlement.payment.paymentMode ? ` · ${settlement.payment.paymentMode}` : ''}
            </p>
            <p>
              <span className="text-muted-foreground">Reference: </span>
              {settlement.payment.transactionReference ?? '—'}
            </p>
            <p className="sm:col-span-2">
              <span className="text-muted-foreground">Recorded by: </span>
              {settlement.payment.paidByDisplayName ?? '—'}
              {settlement.payment.paidAt
                ? ` · ${String(settlement.payment.paidAt).replace('T', ' ').slice(0, 19)}`
                : ''}
            </p>
            {settlement.payment.paymentRemarks ? (
              <p className="sm:col-span-2 text-muted-foreground">{settlement.payment.paymentRemarks}</p>
            ) : null}
            {settlement.payment.isZeroBalance ? (
              <p className="sm:col-span-2 text-xs text-muted-foreground">Zero-balance completion path.</p>
            ) : null}
            {settlement.payment.isNegativeHold ? (
              <p className="sm:col-span-2 text-xs text-warning">
                Negative net — employee payment blocked; Finance recovery / hold required.
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      {payOpen && settlement.canMarkPaid ? (
        <div className="space-y-3 rounded-lg border border-primary/30 bg-primary/5 px-3 py-3 text-sm">
          <p className="font-medium">Record Finance payment</p>
          <p className="text-xs text-muted-foreground">
            Approved net payable {money(settlement.netAmount)}. This records payment in HRMS only.
          </p>
          {settlement.netAmount < 0 ? (
            <p className="text-xs text-warning">
              Net is negative. Submitting will place the settlement OnHold for recovery — it will not be marked Paid.
            </p>
          ) : null}
          {settlement.netAmount === 0 ? (
            <label className="flex items-start gap-2 text-xs">
              <input
                type="checkbox"
                checked={payConfirmZero}
                disabled={busy}
                onChange={(e) => setPayConfirmZero(e.target.checked)}
              />
              <span>I confirm zero-balance completion (no employee disbursement).</span>
            </label>
          ) : null}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Payment date">
              <Input type="date" value={payDate} disabled={busy} onChange={(e) => setPayDate(e.target.value)} />
            </Field>
            <Field label="Payment mode">
              <select
                className="h-9 w-full rounded-md border bg-background px-2 text-sm"
                value={payMode}
                disabled={busy}
                onChange={(e) => setPayMode(e.target.value)}
              >
                {PAYMENT_MODES.map((mode) => (
                  <option key={mode} value={mode}>
                    {mode}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Transaction reference">
              <Input
                value={payRef}
                disabled={busy}
                placeholder={settlement.netAmount > 0 ? 'Required' : 'Optional'}
                onChange={(e) => setPayRef(e.target.value)}
              />
            </Field>
            <Field label="Remarks">
              <Input value={payRemarks} disabled={busy} onChange={(e) => setPayRemarks(e.target.value)} />
            </Field>
            <Field label="Payment evidence (optional PDF/JPG/PNG)">
              <Input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/*"
                disabled={busy}
                onChange={(e) => setPayEvidence(e.target.files?.[0] ?? null)}
              />
            </Field>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              disabled={busy || (settlement.netAmount === 0 && !payConfirmZero)}
              onClick={() => setPayConfirmOpen(true)}
            >
              Confirm &amp; record
            </Button>
            <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => setPayOpen(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={payConfirmOpen}
        onOpenChange={setPayConfirmOpen}
        title={settlement.netAmount < 0 ? 'Hold negative settlement?' : 'Record payment?'}
        description={
          settlement.netAmount < 0
            ? `Place settlement OnHold for negative net ${money(settlement.netAmount)}?`
            : `Record payment of ${money(settlement.netAmount)} via ${payMode}? This does not transfer funds.`
        }
        confirmLabel={settlement.netAmount < 0 ? 'Place on hold' : 'Record payment'}
        onConfirm={async () => {
          setBusy(true);
          try {
            const body = {
              paymentDate: payDate,
              paymentMode: payMode,
              transactionReference: payRef || null,
              remarks: payRemarks || null,
              confirmedAmount: settlement.netAmount,
              confirmZeroBalance: payConfirmZero,
            };
            const data = payEvidence
              ? await offboardingApi.markSettlementPaidWithEvidence(detail.id, body, payEvidence)
              : await offboardingApi.markSettlementPaid(detail.id, body);
            applySettlement(data);
            setPayOpen(false);
            setPayEvidence(null);
            notify.success('Payment recorded.');
            await reload();
            try {
              onCaseChanged(await offboardingApi.get(detail.id));
            } catch {
              /* best-effort */
            }
          } catch (error) {
            notify.error(error, 'Settlement action failed');
            throw error;
          } finally {
            setBusy(false);
          }
        }}
      />

      {(settlement.confirmationDocuments?.length ?? 0) > 0 ? (
        <div className="rounded-lg border">
          <div className="border-b bg-muted/40 px-3 py-2 font-medium">Confirmation documents</div>
          <ul className="divide-y text-xs">
            {settlement.confirmationDocuments!.map((doc) => (
              <li key={doc.id} className="flex items-center justify-between gap-2 px-3 py-2">
                <span>{doc.fileName}</span>
                <span className="text-muted-foreground">
                  {(doc.fileSizeBytes / 1024).toFixed(1)} KB · {doc.documentStatus}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          Confirmation upload attaches supporting evidence only — it does not approve or complete settlement.
        </p>
      )}

      {(settlement.history?.length ?? 0) > 0 ? (
        <details className="rounded-lg border">
          <summary className="cursor-pointer bg-muted/40 px-3 py-2 font-medium">Approval history</summary>
          <ul className="divide-y text-xs">
            {settlement.history!.map((item) => (
              <li key={item.id} className="px-3 py-2">
                <p className="font-medium">
                  {item.action}
                  {item.fromStatus || item.toStatus
                    ? ` · ${item.fromStatus ?? '—'} → ${item.toStatus ?? '—'}`
                    : ''}
                </p>
                {item.remarks ? <p className="text-muted-foreground">{item.remarks}</p> : null}
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      <Dialog open={rejectOpen} onOpenChange={(open) => !open && setRejectOpen(false)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject settlement</DialogTitle>
          </DialogHeader>
          <Textarea value={rejectRemarks} onChange={(e) => setRejectRemarks(e.target.value)} rows={3} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setRejectOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!rejectRemarks.trim() || busy}
              onClick={() => {
                setRejectOpen(false);
                void withBusy(async () => {
                  await offboardingApi.rejectSettlement(detail.id, rejectRemarks.trim());
                }, 'Settlement rejected.');
              }}
            >
              Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function letterStatusTone(status?: string) {
  if (!status) return 'warning' as const;
  if (status === 'Published' || status === 'Sent' || status === 'Approved') return 'success' as const;
  if (status === 'PendingApproval') return 'info' as const;
  return 'warning' as const;
}

function LetterCards({
  detail,
  latest,
  showActions,
  canApprove,
  onPreview,
  onGenerate,
  onSubmitApproval,
  onApprove,
  onPublish,
}: {
  detail: OffboardingDetail;
  latest: (type: string) => OffboardingDocument | undefined;
  showActions: boolean;
  canApprove: boolean;
  onPreview: (value: { title: string; html: string }) => void;
  onGenerate: (type: string, createNewVersion?: boolean) => void;
  onSubmitApproval: (id: string) => void;
  onApprove: (id: string) => void;
  onPublish: (id: string) => void;
}) {
  return (
    <div className="mb-3 space-y-2">
      {(['EXPERIENCE_LETTER', 'RELIEVING_LETTER'] as const).map((type) => {
        const title = type === 'EXPERIENCE_LETTER' ? 'Experience Certificate' : 'Relieving Letter';
        const doc = latest(type);
        const status = doc?.documentStatus;
        const versionLabel = doc?.documentVersion ? `v${doc.documentVersion}` : null;
        return (
          <div key={type} className="rounded-md border p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div>
              <p className="font-medium">{title}</p>
                {versionLabel ? (
                  <p className="text-xs text-muted-foreground">{versionLabel}</p>
                ) : null}
              </div>
              <StatusBadge
                label={status ?? 'Not generated'}
                tone={letterStatusTone(status)}
              />
            </div>
            {showActions ? (
              <div className="flex flex-wrap gap-2">
                {!doc ? (
                  <Button type="button" size="sm" onClick={() => onGenerate(type)}>
                    Generate
                  </Button>
                ) : (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        void offboardingApi
                          .preview(detail.id, doc.id)
                          .then(onPreview)
                          .catch((error) => notify.error(error, 'Preview failed'))
                      }
                    >
                      Preview
                    </Button>
                    {status === 'Uploaded' ? (
                      <Button type="button" size="sm" variant="outline" onClick={() => onSubmitApproval(doc.id)}>
                        Submit for approval
                      </Button>
                    ) : null}
                    {canApprove && (status === 'Uploaded' || status === 'PendingApproval') ? (
                      <Button type="button" size="sm" onClick={() => onApprove(doc.id)}>
                        Approve
                      </Button>
                    ) : null}
                    {canApprove && status === 'Approved' ? (
                      <Button type="button" size="sm" onClick={() => onPublish(doc.id)}>
                        Publish
                      </Button>
                    ) : null}
                    {status === 'Published' || status === 'Sent' ? (
                      <Button type="button" size="sm" variant="outline" onClick={() => onGenerate(type, true)}>
                        New version
                      </Button>
                    ) : null}
                    {status === 'Uploaded' || status === 'PendingApproval' || status === 'Approved' ? (
                      <Button type="button" size="sm" variant="ghost" onClick={() => onGenerate(type)}>
                        Regenerate
                      </Button>
                    ) : null}
                  </>
                )}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
