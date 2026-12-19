import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import { CheckCircle2, FileText, MessageSquare, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterPanel } from '@/components/common/FilterPanel';
import { FilterSelect } from '@/components/common/FilterSelect';
import { MetricCard } from '@/components/common/MetricCard';
import { SearchInput } from '@/components/common/SearchInput';
import type { AccentTone } from '@/components/common/tones';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { PageNotice } from '@/components/feedback/PageNotice';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { LifecycleOpsShell } from '@/modules/lifecycle-ops/components/LifecycleOpsShell';
import { AetramEmailPreview } from '@/modules/settings-ops/components/AetramEmailPreview';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { systemApi, workspaceKeys } from '@/services/hrms/workspace';
import { workplaceApi, workplaceKeys, type NamedRow } from '@/services/hrms/workplace';
import { notify } from '@/services/notification/toast.service';

type SmsRow = {
  id: string;
  code: string;
  name: string;
  body: string;
};

const column = createColumnHelper<SmsRow>();

function asSmsRows(items: NamedRow[]): SmsRow[] {
  return items.map((row) => ({
    id: String(row.id),
    code: String(row.code ?? ''),
    name: String(row.name ?? ''),
    body: String(row.body ?? ''),
  }));
}

export default function SmsTemplatesPage() {
  const queryClient = useQueryClient();
  const [query, setQuery] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [hasBody, setHasBody] = useState<string>();
  const [formOpen, setFormOpen] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [body, setBody] = useState('');

  const list = useQuery({
    queryKey: [...workplaceKeys.all, 'sms'],
    queryFn: workplaceApi.smsTemplates,
  });
  const emailLook = useQuery({
    queryKey: workspaceKeys.emailLook,
    queryFn: systemApi.emailLook,
  });

  const save = useMutation({
    mutationFn: () => {
      if (!code.trim() || !name.trim() || !body.trim()) {
        throw new Error('Code, name and body are required.');
      }
      return workplaceApi.saveSms({ code: code.trim(), name: name.trim(), body: body.trim() });
    },
    onSuccess: async () => {
      notify.success('SMS template saved');
      setFormOpen(false);
      setCode('');
      setName('');
      setBody('');
      await queryClient.invalidateQueries({ queryKey: workplaceKeys.all });
    },
    onError: (error) => notify.error(error, 'Save failed'),
  });

  const rows = asSmsRows(list.data?.items ?? []);
  const withBody = rows.filter((row) => row.body.trim()).length;
  const needle = query.trim().toLowerCase();
  const visible = rows.filter((row) => {
    const matchesBody =
      !hasBody ||
      (hasBody === 'yes' ? Boolean(row.body.trim()) : !row.body.trim());
    const matchesQuery =
      !needle || `${row.code} ${row.name} ${row.body}`.toLowerCase().includes(needle);
    return matchesBody && matchesQuery;
  });

  const columns = useMemo(
    () => [
      column.display({
        id: 'index',
        header: '#',
        meta: { label: '#' },
        enableHiding: false,
        cell: ({ row }) => row.index + 1,
      }),
      column.accessor('code', {
        header: 'Code',
        meta: { label: 'Code' },
        enableHiding: false,
        cell: ({ getValue }) => <span className="font-medium">{getValue() || '—'}</span>,
      }),
      column.accessor('name', {
        header: 'Name',
        meta: { label: 'Name' },
        cell: ({ getValue }) => getValue() || '—',
      }),
      column.accessor('body', {
        header: 'Message',
        meta: { label: 'Message' },
        cell: ({ getValue }) => (
          <span className="line-clamp-2 max-w-md text-muted-foreground">{getValue() || '—'}</span>
        ),
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { label: 'Actions', headerClassName: 'text-right', cellClassName: 'text-right' },
        cell: ({ row: { original } }) => (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              setCode(original.code);
              setName(original.name);
              setBody(original.body);
              setFormOpen(true);
            }}
          >
            View
          </Button>
        ),
      }),
    ],
    [],
  );

  return (
    <LifecycleOpsShell
      title="SMS Templates"
      description="Message templates for SMS notifications."
      actions={
        <Button
          type="button"
          onClick={() => {
            setCode('');
            setName('');
            setBody('');
            setFormOpen(true);
          }}
        >
          <Plus className="size-4" />
          Add template
        </Button>
      }
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <TemplateKpi
          label="Total Templates"
          value={String(rows.length)}
          note="All SMS templates"
          icon={MessageSquare}
          tone="info"
        />
        <TemplateKpi
          label="With message body"
          value={String(withBody)}
          note="Ready to send"
          icon={CheckCircle2}
          tone="success"
        />
        <TemplateKpi
          label="Unique codes"
          value={String(new Set(rows.map((row) => row.code).filter(Boolean)).size)}
          note="Template codes"
          icon={FileText}
          tone="primary"
        />
      </div>

      {list.isError ? <PageNotice tone="danger">{getErrorMessage(list.error)}</PageNotice> : null}

      <section className="space-y-3 rounded-2xl border bg-card p-4 sm:p-5">
        {list.isLoading ? (
          <LoadingState variant="rows" />
        ) : (
          <DataTable
            columns={columns}
            data={visible}
            getRowId={(row) => row.id}
            empty={
              <EmptyState
                title="No SMS templates"
                description="Add a template for notification SMS content."
              />
            }
            toolbar={(table) => (
              <DataTableToolbar
                table={table}
                search={
                  <SearchInput
                    key={searchKey}
                    onSearch={setQuery}
                    placeholder="Search code, name or message"
                  />
                }
                filters={
                  <FilterPanel
                    activeCount={hasBody ? 1 : 0}
                    onReset={() => {
                      setHasBody(undefined);
                      setQuery('');
                      setSearchKey((key) => key + 1);
                    }}
                  >
                    <FilterSelect
                      label="Body"
                      value={hasBody}
                      options={[
                        { value: 'yes', label: 'Has message' },
                        { value: 'no', label: 'Empty' },
                      ]}
                      onChange={setHasBody}
                    />
                  </FilterPanel>
                }
              />
            )}
          />
        )}
      </section>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[92vh] w-[min(72rem,calc(100%-1.5rem))] overflow-y-auto sm:max-w-[72rem]">
          <DialogHeader>
            <DialogTitle>{code || name ? 'SMS template' : 'Add SMS template'}</DialogTitle>
            <p className="text-sm text-muted-foreground">
              Same AETRAM header and footer as email. The SMS message body is shown in the content area.
            </p>
          </DialogHeader>
          <div className="grid gap-5 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
            <div className="grid gap-3 self-start">
              <div className="space-y-1.5">
                <Label htmlFor="sms-code">Code *</Label>
                <Input
                  id="sms-code"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="e.g. LEAVE_APPROVED"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sms-name">Name *</Label>
                <Input
                  id="sms-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Template name"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sms-body">Message body *</Label>
                <Textarea
                  id="sms-body"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  rows={10}
                  placeholder="SMS body text"
                />
              </div>
            </div>
            <div className="min-w-0 space-y-2">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Live preview</p>
              <AetramEmailPreview
                bodyHtml={body}
                look={
                  emailLook.data
                    ? {
                        brand: emailLook.data.brand,
                        logoSrc: emailLook.data.logoBase64,
                        supportUrl: emailLook.data.supportUrl,
                        supportLabel: emailLook.data.supportLabel,
                        noteText: emailLook.data.noteText,
                        footerTitle: emailLook.data.footerTitle,
                        facebookUrl: emailLook.data.facebookUrl,
                        instagramUrl: emailLook.data.instagramUrl,
                        xUrl: emailLook.data.xUrl,
                        linkedInUrl: emailLook.data.linkedInUrl,
                      }
                    : undefined
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="button" disabled={save.isPending} onClick={() => save.mutate()}>
              {save.isPending ? 'Saving…' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </LifecycleOpsShell>
  );
}

function TemplateKpi({
  label,
  value,
  note,
  icon,
  tone,
}: {
  label: string;
  value: string;
  note: string;
  icon: typeof FileText;
  tone: AccentTone;
}) {
  return <MetricCard label={label} value={value} note={note} tone={tone} icon={icon} />;
}
