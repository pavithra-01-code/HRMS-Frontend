import { FilePenLine, Save, Send } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';

import { LoadingState } from '@/components/feedback/LoadingState';
import { PageNotice } from '@/components/feedback/PageNotice';
import { PageTransition } from '@/components/motion/PageTransition';
import { StackField } from '@/components/forms/StackField';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import {
  useEssDeleteExitAttachment,
  useEssExitAttachments,
  useEssExitCase,
  useEssExitContext,
  useEssSaveExitDraft,
  useEssSubmitExit,
  useEssUploadExitAttachment,
} from '@/modules/ess/hooks/useEssExit';
import { isoDate, parseIso } from '@/modules/ess/utils/dates';
import { ExitAttachmentsPanel } from '@/modules/offboarding/components/exit-request/ExitAttachmentsPanel';
import { ExitEmployeeCard } from '@/modules/offboarding/components/exit-request/ExitEmployeeCard';
import { exitGlass, exitGlassInput } from '@/modules/offboarding/components/exit-request/exitGlass';
import { ExitRelievingHero } from '@/modules/offboarding/components/exit-request/ExitRelievingHero';
import { ExitRequestStepper } from '@/modules/offboarding/components/exit-request/ExitRequestStepper';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';

const EDITABLE = new Set(['Draft', 'ClarificationRequested']);
const DETAILS_MAX = 500;
const NOTICE_STATUS_OPTIONS = [
  { value: 'ServedFull', label: 'Served Full' },
  { value: 'Waived', label: 'Waived' },
  { value: 'BuyoutRequired', label: 'Buyout Required' },
] as const;

function todayPlus(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return isoDate(date);
}

function formatShortDate(iso?: string | null) {
  if (!iso) return '—';
  try {
    return parseIso(iso.slice(0, 10)).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}

type ShellProps = {
  title: string;
  description?: string;
  documentTitle?: string;
  children: ReactNode;
};

type SectionProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
};

/** Employee exit initiation — enhanced Request Exit screen. */
export function EmployeeExitRequestPage({
  Shell,
}: {
  Shell?: (props: ShellProps) => ReactNode;
  Section?: (props: SectionProps) => ReactNode;
} = {}) {
  usePageTitle('Request Exit (Offboarding)');

  const context = useEssExitContext();
  const open = context.data?.hasOpenExit === true;
  const exitCase = useEssExitCase(open || context.data?.available === true);
  const attachments = useEssExitAttachments(context.data?.available === true);
  const saveDraft = useEssSaveExitDraft();
  const submit = useEssSubmitExit();
  const uploadAttachment = useEssUploadExitAttachment();
  const deleteAttachment = useEssDeleteExitAttachment();

  const [resignationDate, setResignationDate] = useState(isoDate(new Date()));
  const [lastWorkingDate, setLastWorkingDate] = useState(todayPlus(30));
  const [reason, setReason] = useState('');
  const [otherReason, setOtherReason] = useState('');
  const [details, setDetails] = useState('');
  const [personalEmail, setPersonalEmail] = useState('');
  const [personalMobile, setPersonalMobile] = useState('');
  const [noticePeriodStatus, setNoticePeriodStatus] = useState('ServedFull');
  const [declarationAccepted, setDeclarationAccepted] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (!context.data) return;
    setPersonalEmail(context.data.existingPersonalEmail ?? '');
    const notice = context.data.defaultNoticeDays || 30;
    setLastWorkingDate(context.data.expectedLastWorkingDate?.slice(0, 10) || todayPlus(notice));
    setResignationDate(isoDate(new Date()));
    if (context.data.existingPersonalMobile) {
      setPersonalMobile(context.data.existingPersonalMobile);
    } else if (context.data.phoneDialCode) {
      setPersonalMobile(context.data.phoneDialCode);
    }
  }, [context.data]);

  useEffect(() => {
    const row = exitCase.data;
    if (!row) return;
    setPersonalEmail(row.personalEmail ?? '');
    setPersonalMobile(row.personalMobile ?? '');
    if (row.resignationDate) setResignationDate(row.resignationDate.slice(0, 10));
    if (row.proposedLastWorkingDate || row.lastWorkingDate) {
      setLastWorkingDate(
        (row.proposedLastWorkingDate || row.lastWorkingDate || '').slice(0, 10),
      );
    }
    setReason(row.reason ?? '');
    setOtherReason(row.otherReason ?? '');
    setDetails(row.details ?? '');
    if (row.noticePeriodStatus) setNoticePeriodStatus(row.noticePeriodStatus);
    if (row.declarationAcceptedAt) setDeclarationAccepted(true);
  }, [exitCase.data]);

  const row = exitCase.data;
  const status = row?.status ?? context.data?.openExitStatus ?? null;
  const canEdit = row ? EDITABLE.has(row.status) : true;
  const noticeDays = row?.noticePeriodDays ?? context.data?.defaultNoticeDays ?? 30;
  const attachmentItems = attachments.data ?? [];
  const attachBusy = uploadAttachment.isPending || deleteAttachment.isPending;
  const dialCode = context.data?.phoneDialCode ?? '+91';
  const contractualEnd =
    row?.contractualNoticeEndDate?.slice(0, 10) ||
    context.data?.expectedLastWorkingDate?.slice(0, 10) ||
    (() => {
      try {
        const base = parseIso(resignationDate);
        base.setDate(base.getDate() + noticeDays);
        return isoDate(base);
      } catch {
        return todayPlus(noticeDays);
      }
    })();
  const lwdDiffers = Boolean(lastWorkingDate && contractualEnd && lastWorkingDate !== contractualEnd);
  const confirmedLwd = row?.confirmedLastWorkingDate?.slice(0, 10) || null;
  const needsOther =
    reason === 'Other' || reason === 'Performance / Other';
  const busy = saveDraft.isPending || submit.isPending;

  const buildPayload = (withDeclaration: boolean) => ({
    personalEmail: personalEmail.trim(),
    personalMobile: personalMobile.trim(),
    resignationDate,
    proposedLastWorkingDate: lastWorkingDate,
    noticePeriodDays: noticeDays,
    noticePeriodStatus,
    reason,
    otherReason: needsOther ? otherReason : null,
    details: details || null,
    exitForm: null,
    declarationAccepted: withDeclaration ? declarationAccepted : false,
  });

  const validateForSubmit = () => {
    if (!personalEmail.trim()) {
      notify.warning('Personal email is required');
      return false;
    }
    if (
      context.data?.companyEmail &&
      personalEmail.trim().toLowerCase() === context.data.companyEmail.trim().toLowerCase()
    ) {
      notify.warning('Use a personal email, not your company email');
      return false;
    }
    if (!personalMobile.trim() || personalMobile.trim().replace(/\D/g, '').length < 7) {
      notify.warning('Personal mobile number is required');
      return false;
    }
    if (!reason) {
      notify.warning('Select a reason for leaving');
      return false;
    }
    if (needsOther && !otherReason.trim()) {
      notify.warning('Specify details for the selected reason');
      return false;
    }
    if (!resignationDate) {
      notify.warning('Resignation / notice date is required');
      return false;
    }
    const today = isoDate(new Date());
    if (resignationDate > today) {
      notify.warning('Resignation date cannot be in the future');
      return false;
    }
    if (!lastWorkingDate) {
      notify.warning('Proposed last working day is required');
      return false;
    }
    if (lastWorkingDate < today) {
      notify.warning('Proposed LWD cannot be in the past');
      return false;
    }
    if (lastWorkingDate < resignationDate) {
      notify.warning('Proposed LWD cannot be before the resignation date');
      return false;
    }
    if (context.data?.hasReportingManager === false || !context.data?.reportingManagerName?.trim()) {
      notify.warning('Reporting manager is required before submission. Contact HR.');
      return false;
    }
    if (!declarationAccepted) {
      notify.warning('Accept the employee declaration to submit');
      return false;
    }
    return true;
  };

  const wrap = (children: ReactNode) => {
    if (Shell) {
      return (
        <Shell title="Request Exit (Offboarding)" documentTitle="Request Exit (Offboarding)">
          {children}
        </Shell>
      );
    }
    return <PageTransition className="space-y-4">{children}</PageTransition>;
  };

  if (context.isLoading) {
    return wrap(<LoadingState variant="page" />);
  }

  if (context.isError) {
    return wrap(<PageNotice tone="danger">{getErrorMessage(context.error)}</PageNotice>);
  }

  if (context.data && !context.data.available) {
    return wrap(
      <PageNotice>{context.data.blockedMessage || 'Exit is not available for this account.'}</PageNotice>,
    );
  }

  const ctx = context.data!;

  return wrap(
    <div className="relative space-y-4">
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-x-4 -top-6 h-64 rounded-[2rem] bg-[radial-gradient(70%_80%_at_80%_0%,color-mix(in_oklch,var(--primary)_14%,transparent),transparent_70%)]"
      />

      <ExitRelievingHero />

      <div className="relative grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-4">
          <ExitEmployeeCard context={ctx} noticeDays={noticeDays} />

          <section className={cn(exitGlass, 'p-5 sm:p-6')}>
            <h2 className="text-base font-semibold tracking-tight">Exit Initiation</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Employee-initiated resignation only. Company-initiated exits are started by HR.
            </p>
            <div className="mt-4 rounded-xl border border-primary/25 bg-primary/10 px-4 py-3">
              <p className="text-sm font-semibold text-primary">Resignation</p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                I am voluntarily resigning from the company.
              </p>
            </div>
            <div className="mt-4">
              <StackField label="Separation Type">
                <Input value="Resignation" disabled readOnly className={cn(exitGlassInput, 'opacity-90')} />
              </StackField>
            </div>
          </section>

          <section className={cn(exitGlass, 'p-5 sm:p-6')}>
            <div className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/20 text-primary">
                <FilePenLine className="size-4" aria-hidden />
              </span>
              <div>
                <h2 className="text-base font-semibold tracking-tight">Resignation Details</h2>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Notice dates, reason, and personal contact for exit letters.
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <StackField
                label={
                  <>
                    Resignation / Notice Date <span className="text-destructive">*</span>
                  </>
                }
              >
                <Input
                  type="date"
                  value={resignationDate}
                  disabled={!canEdit}
                  max={isoDate(new Date())}
                  className={exitGlassInput}
                  onChange={(e) => setResignationDate(e.target.value)}
                />
              </StackField>

              <StackField
                label={
                  <>
                    Proposed Last Working Day (LWD) <span className="text-destructive">*</span>
                  </>
                }
                hint={`Contractual notice end date: ${formatShortDate(contractualEnd)} (${noticeDays} days from notice date).`}
              >
                <Input
                  type="date"
                  value={lastWorkingDate}
                  disabled={!canEdit}
                  className={exitGlassInput}
                  onChange={(e) => setLastWorkingDate(e.target.value)}
                />
              </StackField>

              <StackField label="Contractual Notice Period">
                <Input
                  value={`${noticeDays} Days`}
                  disabled
                  readOnly
                  className={cn(exitGlassInput, 'opacity-90')}
                />
              </StackField>

              <StackField label="HR Confirmed Final LWD">
                <Input
                  value={confirmedLwd ? formatShortDate(confirmedLwd) : '— (Will be updated by HR)'}
                  disabled
                  readOnly
                  className={cn(exitGlassInput, 'opacity-90')}
                />
              </StackField>

              <StackField label="Notice Period Status">
                <Select
                  value={noticePeriodStatus}
                  onValueChange={setNoticePeriodStatus}
                  disabled={!canEdit}
                >
                  <SelectTrigger className={exitGlassInput}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {NOTICE_STATUS_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </StackField>

              <StackField
                label={
                  <>
                    Reason for Leaving <span className="text-destructive">*</span>
                  </>
                }
              >
                <Select
                  value={reason || '__none'}
                  onValueChange={(value) => setReason(value === '__none' ? '' : value)}
                  disabled={!canEdit}
                >
                  <SelectTrigger className={exitGlassInput}>
                    <SelectValue placeholder="Select reason" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none">Select reason</SelectItem>
                    {(ctx.exitReasons ?? []).map((item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </StackField>

              {needsOther ? (
                <StackField label="Specify other / performance details" className="sm:col-span-2">
                  <Input
                    value={otherReason}
                    disabled={!canEdit}
                    className={exitGlassInput}
                    onChange={(e) => setOtherReason(e.target.value)}
                  />
                </StackField>
              ) : null}

              <StackField
                label={
                  <>
                    Personal Email <span className="text-destructive">*</span>
                  </>
                }
                hint="Must be a personal email (not your company email)."
              >
                <Input
                  type="email"
                  value={personalEmail}
                  disabled={!canEdit}
                  className={exitGlassInput}
                  onChange={(e) => setPersonalEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </StackField>

              <StackField
                label={
                  <>
                    Personal Mobile <span className="text-destructive">*</span>
                  </>
                }
                hint={`Include country code (e.g. ${dialCode} for this entity).`}
              >
                <Input
                  type="tel"
                  value={personalMobile}
                  disabled={!canEdit}
                  className={exitGlassInput}
                  onChange={(e) => setPersonalMobile(e.target.value)}
                  placeholder={`${dialCode}5xxxxxxx`}
                />
              </StackField>

              <StackField
                label="Additional Comments (Optional)"
                className="sm:col-span-2"
                hint={`${details.length}/${DETAILS_MAX}`}
              >
                <Textarea
                  value={details}
                  disabled={!canEdit}
                  maxLength={DETAILS_MAX}
                  className={exitGlassInput}
                  onChange={(e) => setDetails(e.target.value)}
                  rows={4}
                  placeholder="Optional context for your manager / HR"
                />
              </StackField>
            </div>

            <div className="mt-5 rounded-xl border border-primary/25 bg-primary/10 p-4">
              <p className="text-sm font-semibold text-primary">Notice Period Summary</p>
              <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                <p>
                  <span className="text-muted-foreground">Notice Start Date: </span>
                  {formatShortDate(row?.noticePeriodStartDate || resignationDate)}
                </p>
                <p>
                  <span className="text-muted-foreground">Contractual Notice End: </span>
                  {formatShortDate(contractualEnd)}
                </p>
                <p>
                  <span className="text-muted-foreground">Employee Proposed LWD: </span>
                  {formatShortDate(lastWorkingDate)}
                </p>
                <p>
                  <span className="text-muted-foreground">HR Confirmed LWD: </span>
                  {confirmedLwd ? formatShortDate(confirmedLwd) : '—'}
                </p>
              </div>
            </div>

            {lwdDiffers && canEdit ? (
              <PageNotice className="mt-4" tone="warning">
                Proposed LWD differs from the contractual notice end date (
                {formatShortDate(contractualEnd)}). Final LWD remains subject to manager and HR
                approval.
              </PageNotice>
            ) : null}

            {row?.clarificationRemarks ? (
              <PageNotice className="mt-4" tone="warning">
                Correction required: {row.clarificationRemarks}
              </PageNotice>
            ) : null}
          </section>

          <ExitAttachmentsPanel
            items={attachmentItems}
            canEdit={canEdit}
            busy={attachBusy}
            onUpload={async (files) => {
              for (const file of files) {
                await uploadAttachment.mutateAsync(file);
              }
            }}
            onRemove={(id) => deleteAttachment.mutate(id)}
          />

          <section className={cn(exitGlass, 'p-5 sm:p-6')}>
            <h2 className="text-base font-semibold tracking-tight">Employee Declaration</h2>
            <label className="mt-4 flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
              <Checkbox
                checked={declarationAccepted}
                disabled={!canEdit}
                onCheckedChange={(value) => setDeclarationAccepted(value === true)}
                className="mt-0.5"
              />
              <span>
                I hereby confirm that the information provided in this resignation request is
                accurate. I understand that my proposed last working day is subject to management
                and HR approval, and I agree to complete the required handover and company clearance
                procedures.
              </span>
            </label>
            {row?.declarationAcceptedAt ? (
              <p className="mt-2 text-xs text-muted-foreground">
                Accepted at {new Date(row.declarationAcceptedAt).toLocaleString()}
              </p>
            ) : null}

            {canEdit ? (
              <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  className="gap-2 border-white/20 bg-white/5 hover:bg-white/10"
                  disabled={busy}
                  onClick={async () => {
                    await saveDraft.mutateAsync(buildPayload(false));
                  }}
                >
                  <Save className="size-4" aria-hidden />
                  Save as Draft
                </Button>
                <Button
                  type="button"
                  className="gap-2 bg-primary text-primary-foreground shadow-[0_10px_28px_-12px] shadow-primary hover:bg-primary/90"
                  disabled={
                    busy ||
                    !declarationAccepted ||
                    !personalEmail.trim() ||
                    !reason ||
                    !lastWorkingDate ||
                    !personalMobile.trim()
                  }
                  onClick={() => {
                    if (!validateForSubmit()) return;
                    setConfirmOpen(true);
                  }}
                >
                  <Send className="size-4" aria-hidden />
                  Submit Request
                </Button>
              </div>
            ) : (
              <div className="mt-6">
                <PageNotice>
                  {status === 'Rejected'
                    ? 'This request was rejected. Contact HR if you need to open a new request after the case is closed.'
                    : status === 'ClarificationRequested'
                      ? 'Correction was requested. Update the form, accept the declaration, and resubmit.'
                      : 'This request is with your manager / HR and can no longer be edited here.'}
                </PageNotice>
              </div>
            )}
          </section>
        </div>

        <div className="xl:sticky xl:top-4 xl:self-start">
          <ExitRequestStepper
            status={status}
            history={row?.history ?? []}
            nextAction={row?.nextAction}
            reportingManagerName={row?.reportingManagerName || ctx.reportingManagerName}
            confirmedLwd={confirmedLwd ? formatShortDate(confirmedLwd) : null}
            helpEmail={ctx.helpEmail}
            helpPhone={ctx.helpPhone}
            parallelApprovals={row?.parallelApprovals}
          />
        </div>
      </div>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Submit resignation request?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to submit your resignation request? Once submitted, it will be
              forwarded to the configured approval workflow.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={submit.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={submit.isPending}
              onClick={async (event) => {
                event.preventDefault();
                if (!validateForSubmit()) return;
                await submit.mutateAsync(buildPayload(true));
                setConfirmOpen(false);
              }}
            >
              Confirm submit
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>,
  );
}
