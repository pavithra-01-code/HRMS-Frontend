import {
  Briefcase,
  CheckCircle2,
  ClipboardList,
  Eye,
  FileText,
  FolderOpen,
  Pencil,
  Plus,
  UserCheck,
  Users,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';

import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { PageNotice } from '@/components/feedback/PageNotice';
import { StackField } from '@/components/forms/StackField';
import { PageTransition } from '@/components/motion/PageTransition';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { useEssExitCase, useEssExitContext, useEssSubmitHandover } from '@/modules/ess/hooks/useEssExit';
import { exitGlass, exitGlassInput } from '@/modules/offboarding/components/exit-request/exitGlass';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';

function handoverStatusMeta(status?: string | null): { label: string; tone: StatusTone } {
  const s = (status ?? 'NotStarted').toLowerCase();
  if (s === 'completed' || s === 'approved' || s === 'verified') {
    return { label: status ?? 'Completed', tone: 'success' };
  }
  if (s === 'plansubmitted' || s === 'submitted' || s === 'inprogress') {
    return {
      label: s === 'plansubmitted' ? 'Plan Submitted' : status ?? 'In Progress',
      tone: 'info',
    };
  }
  if (s === 'rejected' || s === 'changesrequested') {
    return { label: status ?? 'Changes Requested', tone: 'warning' };
  }
  return { label: s === 'notstarted' ? 'Not Started' : status ?? 'Not Started', tone: 'neutral' };
}

const SAMPLE_HANDOVER_DATA = {
  recipient: 'Hari Prakash K (Engineering Manager) & Priya Nair (Tech Lead)',
  docsLocation: 'SharePoint > Engineering > Handover > HRMS2.0-KT-2026',
  criticalSystems:
    'HRMS 2.0 Core Platform, Global Payroll Engine (India & UAE), Internal Careers & Offboarding Workflows, Azure DevOps CI/CD Pipelines',
  openItems:
    '1. Finalize Q4 Payroll UAT sign-off\n2. Transfer Azure Key Vault & SQL UAT access ownership\n3. Complete code review for pending sprint PRs',
  keyContacts:
    'Hari Prakash K (Reporting Manager) - hari.prakash@aetraminfotech.com\nPriya Nair (Tech Lead) - priya.nair@aetraminfotech.com',
  pendingApprovals:
    'Manager sign-off on release checklist; IT admin transfer of repository maintainer permissions',
  notes:
    'All runbooks, architecture diagrams, and walkthrough recordings are uploaded to the SharePoint KT folder. Two 1-hour live walkthrough sessions completed with Priya Nair.',
};

/** Work Handover — distinct from Asset Handover; reuses growth/my-exit/handover. */
export function EmployeeWorkHandoverPage() {
  usePageTitle('Work Handover');
  const context = useEssExitContext();
  const open = context.data?.hasOpenExit === true;
  const exitCase = useEssExitCase(open || context.data?.available === true);
  const submit = useEssSubmitHandover();
  const row = exitCase.data;

  const [recipient, setRecipient] = useState('');
  const [criticalSystems, setCriticalSystems] = useState('');
  const [keyContacts, setKeyContacts] = useState('');
  const [pendingApprovals, setPendingApprovals] = useState('');
  const [docsLocation, setDocsLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [openItems, setOpenItems] = useState('');

  const [viewOpen, setViewOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    if (!row) return;
    setRecipient(row.handoverRecipient ?? '');
    setCriticalSystems(row.handoverCriticalSystems ?? '');
    setKeyContacts(row.handoverKeyContacts ?? '');
    setPendingApprovals(row.handoverPendingApprovals ?? '');
    setDocsLocation(row.handoverDocsLocation ?? '');
    setNotes(row.handoverPlanNotes ?? '');
    setOpenItems(row.handoverOpenItemsJson ?? '');
  }, [row]);

  if (context.isLoading || exitCase.isLoading) return <LoadingState variant="page" />;
  if (context.isError) return <PageNotice tone="danger">{getErrorMessage(context.error)}</PageNotice>;
  if (!row) {
    return (
      <PageTransition>
        <PageNotice>Submit and get your exit request approved before starting work handover.</PageNotice>
      </PageTransition>
    );
  }

  const canEdit =
    row.status === 'Approved' ||
    row.status === 'NoticePeriod' ||
    row.status === 'ExitInProgress' ||
    row.handoverStatus === 'NotStarted' ||
    row.handoverStatus === 'PlanSubmitted';

  const hasPlan = Boolean(
    row.handoverRecipient?.trim() ||
      row.handoverCriticalSystems?.trim() ||
      row.handoverDocsLocation?.trim() ||
      row.handoverOpenItemsJson?.trim() ||
      row.handoverKeyContacts?.trim() ||
      row.handoverPendingApprovals?.trim() ||
      row.handoverPlanNotes?.trim() ||
      (row.handoverStatus && row.handoverStatus !== 'NotStarted'),
  );

  const filledCount = [
    row.handoverRecipient,
    row.handoverDocsLocation,
    row.handoverCriticalSystems,
    row.handoverOpenItemsJson,
    row.handoverKeyContacts,
    row.handoverPendingApprovals,
    row.handoverPlanNotes,
  ].filter((v) => Boolean(v?.trim())).length;

  const statusMeta = handoverStatusMeta(row.handoverStatus);

  const fillSampleData = () => {
    setRecipient(SAMPLE_HANDOVER_DATA.recipient);
    setDocsLocation(SAMPLE_HANDOVER_DATA.docsLocation);
    setCriticalSystems(SAMPLE_HANDOVER_DATA.criticalSystems);
    setOpenItems(SAMPLE_HANDOVER_DATA.openItems);
    setKeyContacts(SAMPLE_HANDOVER_DATA.keyContacts);
    setPendingApprovals(SAMPLE_HANDOVER_DATA.pendingApprovals);
    setNotes(SAMPLE_HANDOVER_DATA.notes);
  };

  const openEditDrawer = () => {
    if (!hasPlan && !recipient.trim()) {
      fillSampleData();
    }
    setEditOpen(true);
  };

  const handleSubmit = async () => {
    if (!recipient.trim()) {
      notify.warning('Handover recipient is required');
      return;
    }
    await submit.mutateAsync({
      recipient: recipient.trim(),
      criticalSystems: criticalSystems || null,
      openItemsJson: openItems || null,
      pendingApprovals: pendingApprovals || null,
      keyContacts: keyContacts || null,
      docsLocation: docsLocation || null,
      notes: notes || null,
    });
    setEditOpen(false);
  };

  return (
    <PageTransition className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Work Handover</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Knowledge transfer and project handover (separate from Asset Handover).
          </p>
        </div>
        {canEdit ? (
          <Button type="button" onClick={openEditDrawer}>
            {hasPlan ? <Pencil className="mr-1.5 size-4" /> : <Plus className="mr-1.5 size-4" />}
            {hasPlan ? 'Edit Handover Plan' : 'Submit Handover Plan'}
          </Button>
        ) : null}
      </div>

      {/* Summary KPI Strip */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className={cn(exitGlass, 'flex items-center justify-between p-4')}>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Handover Status</p>
            <div className="mt-2">
              <StatusBadge label={statusMeta.label} tone={statusMeta.tone} />
            </div>
          </div>
          <span className="flex size-9 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-primary">
            <CheckCircle2 className="size-4" />
          </span>
        </div>

        <div className={cn(exitGlass, 'flex items-center justify-between gap-3 p-4')}>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">Handover Recipient</p>
            <p className="mt-1.5 truncate text-sm font-semibold text-foreground">
              {row.handoverRecipient?.trim() || 'Not assigned'}
            </p>
          </div>
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-primary">
            <UserCheck className="size-4" />
          </span>
        </div>

        <div className={cn(exitGlass, 'flex items-center justify-between p-4')}>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Sections Completed</p>
            <p className="mt-1.5 text-lg font-semibold tabular-nums text-foreground">
              {filledCount} <span className="text-xs font-normal text-muted-foreground">/ 7</span>
            </p>
          </div>
          <span className="flex size-9 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-primary">
            <ClipboardList className="size-4" />
          </span>
        </div>
      </div>

      {!canEdit ? (
        <PageNotice>Work handover is locked for the current case status.</PageNotice>
      ) : null}

      {/* Table View */}
      <section className={cn(exitGlass, 'overflow-hidden')}>
        <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Handover Plan Summary</h2>
            <p className="text-xs text-muted-foreground">
              Click the eye icon to inspect full handover details in the side drawer.
            </p>
          </div>
        </div>

        {!hasPlan ? (
          <div className="p-6">
            <EmptyState
              icon={ClipboardList}
              title="No work handover plan submitted yet"
              description="Document your handover recipient, active projects, key contacts, and documents location."
              action={
                canEdit ? (
                  <Button type="button" onClick={openEditDrawer}>
                    <Plus className="mr-1.5 size-4" />
                    Submit Handover Plan
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Handover Recipient</th>
                  <th className="px-4 py-3 font-medium">Active Projects / Systems</th>
                  <th className="px-4 py-3 font-medium">Key Documents Location</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  className="cursor-pointer border-t border-border/50 transition-colors hover:bg-muted/30"
                  onClick={() => setViewOpen(true)}
                >
                  <td className="px-4 py-3.5 font-medium text-foreground">
                    <div className="max-w-[220px] truncate" title={row.handoverRecipient ?? ''}>
                      {row.handoverRecipient?.trim() || '—'}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-muted-foreground">
                    <div className="max-w-[260px] truncate" title={row.handoverCriticalSystems ?? ''}>
                      {row.handoverCriticalSystems?.trim() || '—'}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-muted-foreground">
                    <div className="max-w-[220px] truncate" title={row.handoverDocsLocation ?? ''}>
                      {row.handoverDocsLocation?.trim() || '—'}
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge label={statusMeta.label} tone={statusMeta.tone} />
                  </td>
                  <td
                    className="px-4 py-3.5 text-right"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <div className="inline-flex items-center justify-end gap-1">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => setViewOpen(true)}
                        aria-label="View handover details"
                        title="View details"
                      >
                        <Eye className="size-4 text-primary" />
                      </Button>
                      {canEdit ? (
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() => setEditOpen(true)}
                          aria-label="Edit handover plan"
                          title="Edit plan"
                        >
                          <Pencil className="size-4" />
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Right Drawer: View Handover Details */}
      <Sheet open={viewOpen} onOpenChange={setViewOpen}>
        <SheetContent side="right" className="w-full sm:max-w-xl">
          <div className="flex h-full flex-col">
            <SheetHeader>
              <div className="flex items-start justify-between gap-3 pr-8">
                <div>
                  <SheetTitle className="flex items-center gap-2">
                    <ClipboardList className="size-4 text-primary" aria-hidden />
                    Work Handover Details
                  </SheetTitle>
                  <SheetDescription className="mt-1">
                    Knowledge transfer and project handover summary.
                  </SheetDescription>
                </div>
                <StatusBadge label={statusMeta.label} tone={statusMeta.tone} />
              </div>
            </SheetHeader>

            <SheetBody className="space-y-4">
              <DetailCard
                icon={<UserCheck className="size-4 text-primary" />}
                title="Handover Recipient"
                value={row.handoverRecipient}
              />
              <DetailCard
                icon={<FolderOpen className="size-4 text-primary" />}
                title="Key Documents Location"
                value={row.handoverDocsLocation}
              />
              <DetailCard
                icon={<Briefcase className="size-4 text-primary" />}
                title="Active Projects / Critical Systems"
                value={row.handoverCriticalSystems}
              />
              <DetailCard
                icon={<ClipboardList className="size-4 text-primary" />}
                title="Pending Tasks / Open Items"
                value={row.handoverOpenItemsJson}
              />
              <DetailCard
                icon={<Users className="size-4 text-primary" />}
                title="Client / Key Contacts"
                value={row.handoverKeyContacts}
              />
              <DetailCard
                icon={<CheckCircle2 className="size-4 text-primary" />}
                title="Pending Approvals"
                value={row.handoverPendingApprovals}
              />
              <DetailCard
                icon={<FileText className="size-4 text-primary" />}
                title="Knowledge Transfer Notes"
                value={row.handoverPlanNotes}
              />
            </SheetBody>

            <SheetFooter className="flex-row justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setViewOpen(false)}>
                Close
              </Button>
              {canEdit ? (
                <Button
                  type="button"
                  onClick={() => {
                    setViewOpen(false);
                    setEditOpen(true);
                  }}
                >
                  <Pencil className="mr-1.5 size-4" />
                  Edit Plan
                </Button>
              ) : null}
            </SheetFooter>
          </div>
        </SheetContent>
      </Sheet>

      {/* Right Drawer: Submit / Edit Work Handover Plan */}
      <Sheet open={editOpen} onOpenChange={setEditOpen}>
        <SheetContent side="right" className="w-full sm:max-w-xl">
          <form
            className="flex h-full flex-col"
            onSubmit={(event) => {
              event.preventDefault();
              void handleSubmit();
            }}
          >
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                <ClipboardList className="size-4 text-primary" aria-hidden />
                {hasPlan ? 'Edit Work Handover Plan' : 'Submit Work Handover Plan'}
              </SheetTitle>
              <SheetDescription>
                Fill in your handover details so your team has full context before your last working day.
              </SheetDescription>
            </SheetHeader>

            <SheetBody className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <StackField label="Handover recipient">
                  <Input
                    value={recipient}
                    disabled={!canEdit || submit.isPending}
                    className={exitGlassInput}
                    placeholder="Name & role of recipient"
                    required
                    onChange={(e) => setRecipient(e.target.value)}
                  />
                </StackField>
                <StackField label="Key documents location">
                  <Input
                    value={docsLocation}
                    disabled={!canEdit || submit.isPending}
                    className={exitGlassInput}
                    placeholder="SharePoint / Drive / Wiki link"
                    onChange={(e) => setDocsLocation(e.target.value)}
                  />
                </StackField>
                <StackField label="Active projects / critical systems" className="sm:col-span-2">
                  <Textarea
                    value={criticalSystems}
                    disabled={!canEdit || submit.isPending}
                    className={exitGlassInput}
                    rows={3}
                    placeholder="List active projects, repos, pipelines, or systems"
                    onChange={(e) => setCriticalSystems(e.target.value)}
                  />
                </StackField>
                <StackField label="Pending tasks / open items" className="sm:col-span-2">
                  <Textarea
                    value={openItems}
                    disabled={!canEdit || submit.isPending}
                    className={exitGlassInput}
                    rows={3}
                    placeholder="Any pending tasks or open items to be transitioned"
                    onChange={(e) => setOpenItems(e.target.value)}
                  />
                </StackField>
                <StackField label="Client / key contacts" className="sm:col-span-2">
                  <Textarea
                    value={keyContacts}
                    disabled={!canEdit || submit.isPending}
                    className={exitGlassInput}
                    rows={2}
                    placeholder="Key stakeholders, managers, or client contacts"
                    onChange={(e) => setKeyContacts(e.target.value)}
                  />
                </StackField>
                <StackField label="Pending approvals" className="sm:col-span-2">
                  <Textarea
                    value={pendingApprovals}
                    disabled={!canEdit || submit.isPending}
                    className={exitGlassInput}
                    rows={2}
                    placeholder="Any pending PRs, access requests, or sign-offs"
                    onChange={(e) => setPendingApprovals(e.target.value)}
                  />
                </StackField>
                <StackField label="Knowledge transfer notes" className="sm:col-span-2">
                  <Textarea
                    value={notes}
                    disabled={!canEdit || submit.isPending}
                    className={exitGlassInput}
                    rows={3}
                    placeholder="Additional notes, walkthrough schedule, or tips"
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </StackField>
              </div>
            </SheetBody>

            <SheetFooter className="flex-row items-center justify-between gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={submit.isPending || !canEdit}
                onClick={fillSampleData}
              >
                Fill Sample Data
              </Button>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={submit.isPending}
                  onClick={() => setEditOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={submit.isPending || !canEdit}>
                  {submit.isPending ? 'Submitting…' : 'Submit Work Handover Plan'}
                </Button>
              </div>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </PageTransition>
  );
}

function DetailCard({
  icon,
  title,
  value,
}: {
  icon: ReactNode;
  title: string;
  value?: string | null;
}) {
  return (
    <div className="rounded-xl border border-border/70 bg-card/60 p-3.5">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {icon}
        <span>{title}</span>
      </div>
      <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
        {value?.trim() || 'Not provided'}
      </p>
    </div>
  );
}
