import { createColumnHelper } from '@tanstack/react-table';
import { Download, Eye, Plus, Send, Trash2, UserPlus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';

import { FilterSelect } from '@/components/common/FilterSelect';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  candidateOnboardingApi,
  candidateOnboardingKeys,
  type CandInvitationRow,
  type EligibleAcceptedCandidate,
} from '@/services/hrms/candidateOnboardings';
import { notify } from '@/services/notification/toast.service';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Option } from '@/types/common/common.types';

import { LifecycleOpsShell } from '../components/LifecycleOpsShell';
import { dayLabel, lifecycleTone } from '../utils/status';
import { InvitationDetailSheet } from './CandidateReviewPages';
import { InvitationFormSheet } from './NewInvitationPage';

const INVITE_STATUSES = [
  'Draft',
  'InvitationSent',
  'InProgress',
  'Submitted',
  'UnderReview',
  'CorrectionRequired',
  'Approved',
  'Rejected',
  'ConvertedToEmployee',
  'Cancelled',
  'Expired',
] as const;

const STATUS_OPTIONS: Option[] = INVITE_STATUSES.map((status) => ({
  value: status,
  label: status,
}));

const SENDABLE = new Set([
  'Draft',
  'InvitationSent',
  'InvitationOpened',
  'InProgress',
  'CorrectionRequired',
]);

const column = createColumnHelper<CandInvitationRow>();

export default function InvitationsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<string>();
  const [pending, setPending] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [viewId, setViewId] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);
  const [importTemplateId, setImportTemplateId] = useState('');

  const access = useQuery({
    queryKey: [...candidateOnboardingKeys.all, 'access'],
    queryFn: candidateOnboardingApi.access,
  });
  const list = useQuery({
    queryKey: candidateOnboardingKeys.invitations({
      searchTerm: search || undefined,
      status: status || undefined,
    }),
    queryFn: () =>
      candidateOnboardingApi.invitations({
        searchTerm: search || undefined,
        status: status || undefined,
      }),
  });
  const eligible = useQuery({
    queryKey: candidateOnboardingKeys.eligibleAccepted,
    queryFn: candidateOnboardingApi.eligibleAcceptedOffers,
    enabled: importOpen,
  });
  const templates = useQuery({
    queryKey: candidateOnboardingKeys.templates,
    queryFn: candidateOnboardingApi.templates,
    enabled: importOpen,
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: candidateOnboardingKeys.all });
  };

  const send = useMutation({
    mutationFn: (id: string) => candidateOnboardingApi.sendInvitation(id),
    onSuccess: async () => {
      notify.success('Invitation sent');
      await refresh();
    },
    onError: (error) => notify.error(error, 'Send failed'),
  });
  const remove = useMutation({
    mutationFn: (id: string) => candidateOnboardingApi.deleteInvitation(id),
    onSuccess: async () => {
      notify.success('Invitation deleted');
      setPending(null);
      await refresh();
    },
    onError: (error) => notify.error(error, 'Could not delete invitation'),
  });
  const importInvite = useMutation({
    mutationFn: async () => {
      if (!selectedOfferId) throw new Error('Select an accepted candidate.');
      if (!importTemplateId) throw new Error('Select an onboarding template.');
      return candidateOnboardingApi.createInvitationFromOffer({
        offerId: selectedOfferId,
        templateId: importTemplateId,
        sendImmediately: false,
      });
    },
    onSuccess: async (created) => {
      notify.success(`Invitation draft created for ${created.firstName} ${created.lastName}.`);
      setImportOpen(false);
      setSelectedOfferId(null);
      setImportTemplateId('');
      await refresh();
      setViewId(created.id);
    },
    onError: (error) => notify.error(error, 'Could not import candidate'),
  });

  const rows = list.data?.items ?? [];
  const eligibleRows = eligible.data ?? [];

  const columns = useMemo(
    () => [
      column.accessor((row) => `${row.firstName} ${row.lastName}`, {
        id: 'candidate',
        header: 'Candidate',
        meta: { label: 'Candidate' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <button
            type="button"
            className="text-left font-medium text-primary hover:underline"
            onClick={() => setViewId(original.id)}
          >
            {original.firstName} {original.lastName}
          </button>
        ),
      }),
      column.accessor('personalEmail', {
        header: 'Email',
        meta: { label: 'Email', cellClassName: 'text-[13px] text-muted-foreground' },
      }),
      column.accessor((row) => row.templateName || 'No template', {
        id: 'template',
        header: 'Template',
        meta: { label: 'Template' },
      }),
      column.accessor('status', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => (
          <StatusBadge label={getValue()} tone={lifecycleTone(getValue())} />
        ),
      }),
      column.accessor('expiresAt', {
        header: 'Expires',
        meta: { label: 'Expires', cellClassName: 'whitespace-nowrap text-[13px]' },
        cell: ({ getValue }) => dayLabel(getValue()),
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { label: 'Actions', headerClassName: 'text-right', cellClassName: 'text-right' },
        enableSorting: false,
        cell: ({ row: { original } }) => {
          const actions = [
            {
              label: 'View',
              icon: Eye,
              onSelect: () => setViewId(original.id),
            },
            ...(SENDABLE.has(original.status)
              ? [
                  {
                    label: original.status === 'Draft' ? 'Send' : 'Resend',
                    icon: Send,
                    onSelect: () => send.mutate(original.id),
                  },
                ]
              : []),
            ...(original.status === 'Approved'
              ? [
                  {
                    label: 'Convert',
                    icon: Plus,
                    onSelect: () => navigate(`/ops/onboard/convert?id=${original.id}`),
                  },
                ]
              : []),
            {
              label: 'Delete',
              icon: Trash2,
              destructive: true as const,
              onSelect: () => setPending(original.id),
            },
          ];
          return (
            <DataTableRowActions
              label={`${original.firstName} ${original.lastName}`}
              actions={actions}
            />
          );
        },
      }),
    ],
    [navigate, send],
  );

  return (
    <LifecycleOpsShell
      title="Candidate invitations"
      description="Invite candidates, review submissions, approve, and convert to employees."
      actions={
        access.data?.canCreate ? (
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSelectedOfferId(null);
                setImportTemplateId('');
                setImportOpen(true);
              }}
            >
              <Download />
              Import Accepted Candidates
            </Button>
            <Button type="button" onClick={() => setCreateOpen(true)}>
              <Plus />
              New invitation
            </Button>
          </div>
        ) : null
      }
    >
      <InvitationFormSheet open={createOpen} onOpenChange={setCreateOpen} />
      <InvitationDetailSheet
        invitationId={viewId}
        open={Boolean(viewId)}
        onOpenChange={(open) => {
          if (!open) setViewId(null);
        }}
      />
      {list.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(list.error)}
        </p>
      ) : (
        <DataTable
          columns={columns}
          data={rows}
          isLoading={list.isLoading}
          isFetching={list.isFetching}
          getRowId={(row) => row.id}
          onRowClick={(row) => setViewId(row.id)}
          empty={
            <EmptyState
              title="No invitations"
              description="Import an accepted ATS offer or create an invitation to start candidate onboarding."
            />
          }
          toolbar={(table) => (
            <DataTableToolbar
              table={table}
              search={
                <SearchInput onSearch={setSearch} placeholder="Search name, code or email" />
              }
              filters={
                <FilterSelect
                  label="Statuses"
                  value={status}
                  options={STATUS_OPTIONS}
                  onChange={setStatus}
                />
              }
            />
          )}
        />
      )}

      <Dialog
        open={importOpen}
        onOpenChange={(open) => {
          setImportOpen(open);
          if (!open) {
            setSelectedOfferId(null);
            setImportTemplateId('');
          }
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Import accepted candidates</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Shows ATS offers that are accepted and not already linked to an active onboarding
            invitation. Candidate details are loaded from ATS — no manual re-entry.
          </p>
          {eligible.isError ? (
            <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
              {getErrorMessage(eligible.error)}
            </p>
          ) : eligible.isLoading ? (
            <p className="text-sm text-muted-foreground">Loading accepted offers…</p>
          ) : eligibleRows.length === 0 ? (
            <EmptyState
              title="No eligible candidates"
              description="Accept a released offer in ATS Offer Management first."
            />
          ) : (
            <div className="space-y-2">
              {eligibleRows.map((row: EligibleAcceptedCandidate) => {
                const selected = selectedOfferId === row.offerId;
                return (
                  <button
                    key={row.offerId}
                    type="button"
                    onClick={() => setSelectedOfferId(row.offerId)}
                    className={`w-full rounded-lg border px-3 py-3 text-left transition ${
                      selected
                        ? 'border-primary bg-primary/10'
                        : 'border-border/60 hover:border-primary/40'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-medium">{row.candidateName}</p>
                        <p className="text-[13px] text-muted-foreground">{row.email}</p>
                      </div>
                      <StatusBadge label={row.onboardingStatus} tone="warning" />
                    </div>
                    <div className="mt-2 grid gap-1 text-[12px] text-muted-foreground sm:grid-cols-2">
                      <span>Candidate: {row.candidateCode || row.candidateId.slice(0, 8)}</span>
                      <span>Job: {row.jobCode || '—'}</span>
                      <span>Designation: {row.designation || '—'}</span>
                      <span>Department: {row.department || '—'}</span>
                      <span>Offer: {row.offerNumber}</span>
                      <span>Join: {row.proposedJoinDate || '—'}</span>
                      <span>Mobile: {row.phone || '—'}</span>
                      <span>
                        Accepted:{' '}
                        {row.offerAcceptedAt ? dayLabel(row.offerAcceptedAt) : '—'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="space-y-1.5">
            <Label>
              Onboarding template <span className="text-destructive">*</span>
            </Label>
            <Select
              value={importTemplateId || '__none'}
              onValueChange={(value) => setImportTemplateId(value === '__none' ? '' : value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select template" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none">-- Select template --</SelectItem>
                {(templates.data ?? [])
                  .filter((template) => template.isActive)
                  .map((template) => (
                    <SelectItem key={template.id} value={template.id}>
                      {template.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setImportOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={importInvite.isPending || !selectedOfferId || !importTemplateId}
              onClick={() => importInvite.mutate()}
            >
              <UserPlus />
              {importInvite.isPending ? 'Creating…' : 'Create invitation'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(pending)} onOpenChange={(open) => !open && setPending(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete invitation?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            This will permanently remove the candidate invitation and all associated data.
          </p>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setPending(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={remove.isPending}
              onClick={() => pending && remove.mutate(pending)}
            >
              Yes, delete permanently
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </LifecycleOpsShell>
  );
}
