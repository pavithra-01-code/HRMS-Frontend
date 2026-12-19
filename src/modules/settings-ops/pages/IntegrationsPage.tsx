import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import {
  CheckCircle2,
  Database,
  Droplets,
  Fingerprint,
  Mail,
  MessageCircle,
  Plus,
  Plug,
  Unplug,
  type LucideIcon,
} from 'lucide-react';
import { useMemo, useState } from 'react';

import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { TableRowIconActions } from '@/components/common/EditDeleteIconButtons';
import { FilterPanel } from '@/components/common/FilterPanel';
import { FilterSelect } from '@/components/common/FilterSelect';
import { MetricCard } from '@/components/common/MetricCard';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { PageNotice } from '@/components/feedback/PageNotice';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LifecycleOpsShell } from '@/modules/lifecycle-ops/components/LifecycleOpsShell';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  systemApi,
  workspaceKeys,
  type IntegrationDetail,
  type IntegrationRow,
  type SaveIntegrationBody,
} from '@/services/hrms/workspace';
import { notify } from '@/services/notification/toast.service';
import type { Option } from '@/types/common/common.types';

const column = createColumnHelper<IntegrationRow>();

const TYPE_OPTIONS: Option[] = [
  { value: 'SMTP', label: 'SMTP' },
  { value: 'SMS', label: 'SMS' },
  { value: 'Attendance', label: 'Attendance' },
  { value: 'Payroll', label: 'Payroll' },
  { value: 'Messaging', label: 'Messaging' },
];

const STATUS_OPTIONS: Option[] = [
  { value: 'Connected', label: 'Connected' },
  { value: 'Disconnected', label: 'Disconnected' },
  { value: 'Inactive', label: 'Inactive' },
];

const CATALOG_ADD: Option[] = [
  { value: 'SMTP', label: 'Email Service (SMTP)' },
  { value: 'SMS', label: 'SMS Gateway' },
  { value: 'Attendance', label: 'Biometric Attendance' },
  { value: 'Payroll', label: 'Payroll Sync' },
  { value: 'Messaging', label: 'WhatsApp Alerts' },
];

const TYPE_ICON: Record<string, LucideIcon> = {
  SMTP: Mail,
  SMS: MessageCircle,
  Attendance: Fingerprint,
  Payroll: Database,
  Messaging: MessageCircle,
};

const STATUS_TONE: Record<string, StatusTone> = {
  Connected: 'success',
  Disconnected: 'danger',
  Inactive: 'neutral',
};

type EditForm = {
  id: string;
  name: string;
  provider: string;
  isActive: boolean;
  integrationType: string;
  isPlaceholder: boolean;
  smtpEnabled: boolean;
  host: string;
  port: string;
  useSsl: boolean;
  username: string;
  password: string;
  hasPassword: boolean;
  fromAddress: string;
  fromName: string;
  isEmailNotification: boolean;
  vendorCompanyId: string;
  defaultTimeZoneId: string;
  duplicateWindowSeconds: string;
  testToEmail: string;
};

function toForm(detail: IntegrationDetail): EditForm {
  return {
    id: detail.id,
    name: detail.name,
    provider: detail.provider ?? '',
    isActive: detail.isActive,
    integrationType: detail.integrationType,
    isPlaceholder: detail.isPlaceholder,
    smtpEnabled: detail.smtp?.enabled ?? true,
    host: detail.smtp?.host ?? '',
    port: String(detail.smtp?.port ?? 587),
    useSsl: detail.smtp?.useSsl ?? true,
    username: detail.smtp?.username ?? '',
    password: '',
    hasPassword: detail.smtp?.hasPassword ?? false,
    fromAddress: detail.smtp?.fromAddress ?? '',
    fromName: detail.smtp?.fromName ?? 'Aetram HRMS',
    isEmailNotification: detail.smtp?.isEmailNotification ?? true,
    vendorCompanyId: detail.biometric?.vendorCompanyId ?? '',
    defaultTimeZoneId: detail.biometric?.defaultTimeZoneId ?? 'India Standard Time',
    duplicateWindowSeconds: String(detail.biometric?.duplicateWindowSeconds ?? 30),
    testToEmail: '',
  };
}

function formatSync(value?: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function IntegrationsPage() {
  const queryClient = useQueryClient();
  const [query, setQuery] = useState('');
  const [searchKey, setSearchKey] = useState(0);
  const [type, setType] = useState<string>();
  const [status, setStatus] = useState<string>();
  const [form, setForm] = useState<EditForm | null>(null);
  const [readOnly, setReadOnly] = useState(false);
  const [addType, setAddType] = useState<string>('SMTP');
  const [addOpen, setAddOpen] = useState(false);

  const list = useQuery({
    queryKey: workspaceKeys.integrations,
    queryFn: systemApi.integrations,
  });

  const save = useMutation({
    mutationFn: (body: { id: string; payload: SaveIntegrationBody }) =>
      systemApi.saveIntegration(body.id, body.payload),
    onSuccess: async () => {
      notify.success('Integration saved');
      setForm(null);
      setReadOnly(false);
      await queryClient.invalidateQueries({ queryKey: workspaceKeys.integrations });
    },
    onError: (error) => notify.error(error, 'Could not save integration'),
  });

  const create = useMutation({
    mutationFn: () => systemApi.createIntegration(addType),
    onSuccess: async () => {
      notify.success('Integration added');
      setAddOpen(false);
      await queryClient.invalidateQueries({ queryKey: workspaceKeys.integrations });
    },
    onError: (error) => notify.error(error, 'Could not add integration'),
  });

  const testEmail = useMutation({
    mutationFn: (body: { id: string; toEmail: string }) =>
      systemApi.testIntegrationEmail(body.id, body.toEmail),
    onSuccess: async () => {
      notify.success('Test email sent');
      await queryClient.invalidateQueries({ queryKey: workspaceKeys.integrations });
    },
    onError: (error) => notify.error(error, 'SMTP test failed'),
  });

  const openForm = async (row: IntegrationRow, mode: 'view' | 'edit') => {
    try {
      const detail = await systemApi.integration(row.id);
      setReadOnly(mode === 'view' || detail.isPlaceholder);
      setForm(toForm(detail));
    } catch (error) {
      notify.error(error, 'Could not load integration');
    }
  };

  const rows = list.data?.items ?? [];
  const summary = list.data?.summary ?? {
    total: rows.length,
    connected: rows.filter((row) => row.connectionStatus === 'Connected').length,
    disconnected: rows.filter((row) => row.connectionStatus === 'Disconnected').length,
    inactive: rows.filter((row) => row.connectionStatus === 'Inactive').length,
  };

  const needle = query.trim().toLowerCase();
  const visible = rows.filter((row) => {
    const matchesType = !type || row.integrationType === type;
    const matchesStatus = !status || row.connectionStatus === status;
    const matchesQuery =
      !needle ||
      `${row.name} ${row.provider ?? ''} ${row.integrationType}`.toLowerCase().includes(needle);
    return matchesType && matchesStatus && matchesQuery;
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
      column.accessor('name', {
        header: 'Integration Name',
        meta: { label: 'Integration Name' },
        enableHiding: false,
        cell: ({ row: { original } }) => {
          const Icon = TYPE_ICON[original.integrationType] ?? Plug;
          return (
            <span className="flex min-w-0 items-center gap-2.5">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
                <Icon className="size-4" aria-hidden />
              </span>
              <span className="truncate font-medium">{original.name}</span>
            </span>
          );
        },
      }),
      column.accessor('integrationType', {
        header: 'Type',
        meta: { label: 'Type' },
        cell: ({ getValue }) => getValue(),
      }),
      column.accessor('provider', {
        header: 'Provider',
        meta: { label: 'Provider' },
        cell: ({ getValue }) => getValue() || '—',
      }),
      column.accessor('connectionStatus', {
        header: 'Connection Status',
        meta: { label: 'Connection Status' },
        cell: ({ getValue }) => (
          <StatusBadge label={getValue()} tone={STATUS_TONE[getValue()] ?? 'neutral'} />
        ),
      }),
      column.accessor('lastSyncDate', {
        header: 'Last Sync',
        meta: { label: 'Last Sync' },
        cell: ({ getValue }) => formatSync(getValue()),
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { label: 'Actions', headerClassName: 'text-right', cellClassName: 'text-right' },
        enableSorting: false,
        cell: ({ row: { original } }) => (
          <TableRowIconActions
            onView={() => void openForm(original, 'view')}
            onEdit={() => void openForm(original, 'edit')}
          />
        ),
      }),
    ],
    [],
  );

  const submitSave = () => {
    if (!form || form.isPlaceholder) return;
    const payload: SaveIntegrationBody = {
      name: form.name.trim(),
      provider: form.provider.trim(),
      isActive: form.isActive,
    };
    if (form.integrationType === 'SMTP') {
      payload.smtp = {
        enabled: form.smtpEnabled,
        host: form.host.trim(),
        port: Number(form.port) || 587,
        useSsl: form.useSsl,
        username: form.username.trim(),
        password: form.password.trim() || undefined,
        fromAddress: form.fromAddress.trim(),
        fromName: form.fromName.trim(),
        isEmailNotification: form.isEmailNotification,
      };
    } else if (form.integrationType === 'Attendance') {
      payload.biometric = {
        vendorCompanyId: form.vendorCompanyId.trim() || null,
        defaultTimeZoneId: form.defaultTimeZoneId.trim() || 'India Standard Time',
        duplicateWindowSeconds: Number(form.duplicateWindowSeconds) || 30,
      };
    }
    save.mutate({ id: form.id, payload });
  };

  return (
    <LifecycleOpsShell
      title="Integrations"
      description="Configure and manage external service providers and system integrations."
      actions={
        <Button type="button" onClick={() => setAddOpen(true)}>
          <Plus className="size-4" />
          Add Integration
        </Button>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total Integrations"
          value={String(summary.total)}
          note="Catalog"
          tone="violet"
          icon={Plug}
        />
        <MetricCard
          label="Connected"
          value={String(summary.connected)}
          note="Ready"
          tone="success"
          icon={CheckCircle2}
        />
        <MetricCard
          label="Disconnected"
          value={String(summary.disconnected)}
          note="Needs setup"
          tone="danger"
          icon={Unplug}
        />
        <MetricCard
          label="Inactive"
          value={String(summary.inactive)}
          note="Off or coming soon"
          tone="neutral"
          icon={Droplets}
        />
      </div>

      {list.isError ? <PageNotice tone="danger">{getErrorMessage(list.error)}</PageNotice> : null}

      <section className="space-y-3 rounded-2xl border bg-card p-4 sm:p-5">
        <DataTable
          columns={columns}
          data={visible}
          isLoading={list.isLoading}
          isFetching={list.isFetching}
          getRowId={(row) => row.id}
          empty={
            <EmptyState
              title="No integrations"
              description="Add an integration from the catalog to configure email, biometric, or messaging."
            />
          }
          toolbar={(table) => (
            <DataTableToolbar
              table={table}
              search={
                <SearchInput
                  key={searchKey}
                  onSearch={setQuery}
                  placeholder="Search integrations..."
                />
              }
              filters={
                <FilterPanel
                  activeCount={Number(Boolean(type)) + Number(Boolean(status))}
                  onReset={() => {
                    setType(undefined);
                    setStatus(undefined);
                    setQuery('');
                    setSearchKey((key) => key + 1);
                  }}
                >
                  <FilterSelect label="Type" value={type} options={TYPE_OPTIONS} onChange={setType} />
                  <FilterSelect
                    label="Status"
                    value={status}
                    options={STATUS_OPTIONS}
                    onChange={setStatus}
                  />
                </FilterPanel>
              }
            />
          )}
        />
      </section>

      <CompactFormSheet
        open={form !== null}
        onOpenChange={(open) => {
          if (!open) {
            setForm(null);
            setReadOnly(false);
          }
        }}
        title={readOnly ? `View ${form?.name ?? 'integration'}` : `Configure ${form?.name ?? 'integration'}`}
        description={
          form?.isPlaceholder
            ? 'This connector is listed for planning. Provider APIs are not wired yet.'
            : 'Settings are stored encrypted in the database. Leave password blank to keep the current value.'
        }
        width="lg"
        footer={
          form && !readOnly && !form.isPlaceholder ? (
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setForm(null)}>
                Cancel
              </Button>
              <Button type="button" disabled={save.isPending} onClick={submitSave}>
                Save
              </Button>
            </div>
          ) : (
            <div className="flex justify-end">
              <Button type="button" variant="outline" onClick={() => setForm(null)}>
                Close
              </Button>
            </div>
          )
        }
      >
        {form ? (
          <div className="grid gap-3">
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input
                value={form.name}
                disabled={readOnly || form.isPlaceholder}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Provider</Label>
              <Input
                value={form.provider}
                disabled={readOnly || form.isPlaceholder}
                onChange={(e) => setForm({ ...form, provider: e.target.value })}
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={form.isActive}
                disabled={readOnly || form.isPlaceholder}
                onCheckedChange={(checked) => setForm({ ...form, isActive: checked === true })}
              />
              Active
            </label>

            {form.integrationType === 'SMTP' ? (
              <>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={form.smtpEnabled}
                    disabled={readOnly}
                    onCheckedChange={(checked) =>
                      setForm({ ...form, smtpEnabled: checked === true })
                    }
                  />
                  SMTP enabled
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={form.isEmailNotification}
                    disabled={readOnly}
                    onCheckedChange={(checked) =>
                      setForm({ ...form, isEmailNotification: checked === true })
                    }
                  />
                  Send email notifications
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label>Host</Label>
                    <Input
                      value={form.host}
                      disabled={readOnly}
                      onChange={(e) => setForm({ ...form, host: e.target.value })}
                      placeholder="smtp.example.com"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Port</Label>
                    <Input
                      value={form.port}
                      disabled={readOnly}
                      onChange={(e) => setForm({ ...form, port: e.target.value })}
                    />
                  </div>
                  <label className="flex items-end gap-2 pb-2 text-sm">
                    <Checkbox
                      checked={form.useSsl}
                      disabled={readOnly}
                      onCheckedChange={(checked) =>
                        setForm({ ...form, useSsl: checked === true })
                      }
                    />
                    Use SSL / STARTTLS
                  </label>
                  <div className="space-y-1.5">
                    <Label>Username</Label>
                    <Input
                      value={form.username}
                      disabled={readOnly}
                      onChange={(e) => setForm({ ...form, username: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Password {form.hasPassword ? '(saved)' : ''}</Label>
                    <Input
                      type="password"
                      value={form.password}
                      disabled={readOnly}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      placeholder={form.hasPassword ? '••••••••' : 'Enter password'}
                      autoComplete="new-password"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>From address</Label>
                    <Input
                      value={form.fromAddress}
                      disabled={readOnly}
                      onChange={(e) => setForm({ ...form, fromAddress: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>From name</Label>
                    <Input
                      value={form.fromName}
                      disabled={readOnly}
                      onChange={(e) => setForm({ ...form, fromName: e.target.value })}
                    />
                  </div>
                </div>
                {!readOnly ? (
                  <div className="grid gap-2 rounded-xl border bg-muted/30 p-3">
                    <Label>Test connection</Label>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <Input
                        value={form.testToEmail}
                        onChange={(e) => setForm({ ...form, testToEmail: e.target.value })}
                        placeholder="you@company.com"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        disabled={testEmail.isPending || !form.testToEmail.trim()}
                        onClick={() =>
                          testEmail.mutate({ id: form.id, toEmail: form.testToEmail.trim() })
                        }
                      >
                        Send test
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Saves are separate — save SMTP settings first, then send a test.
                    </p>
                  </div>
                ) : null}
              </>
            ) : null}

            {form.integrationType === 'Attendance' ? (
              <div className="grid gap-3">
                <div className="space-y-1.5">
                  <Label>Vendor company Public ID</Label>
                  <Input
                    value={form.vendorCompanyId}
                    disabled={readOnly}
                    onChange={(e) => setForm({ ...form, vendorCompanyId: e.target.value })}
                    placeholder="00000000-0000-0000-0000-000000000000"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Default time zone</Label>
                  <Input
                    value={form.defaultTimeZoneId}
                    disabled={readOnly}
                    onChange={(e) => setForm({ ...form, defaultTimeZoneId: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Duplicate window (seconds)</Label>
                  <Input
                    value={form.duplicateWindowSeconds}
                    disabled={readOnly}
                    onChange={(e) =>
                      setForm({ ...form, duplicateWindowSeconds: e.target.value })
                    }
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Device API keys stay on the Biometric Devices page.
                </p>
              </div>
            ) : null}

            {form.isPlaceholder ? (
              <PageNotice tone="info">
                Coming soon — no secrets are stored for this connector until the provider is
                implemented.
              </PageNotice>
            ) : null}
          </div>
        ) : null}
      </CompactFormSheet>

      <CompactFormSheet
        open={addOpen}
        onOpenChange={setAddOpen}
        title="Add integration"
        description="Choose a catalog connector. Each type can appear once per company."
        width="md"
        footer={
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="button" disabled={create.isPending} onClick={() => create.mutate()}>
              Add
            </Button>
          </div>
        }
      >
        <div className="space-y-1.5">
          <Label>Type</Label>
          <select
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            value={addType}
            onChange={(e) => setAddType(e.target.value)}
          >
            {CATALOG_ADD.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </CompactFormSheet>
    </LifecycleOpsShell>
  );
}
