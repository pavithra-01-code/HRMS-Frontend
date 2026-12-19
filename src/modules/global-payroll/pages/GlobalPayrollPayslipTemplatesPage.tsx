import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import type { GlobalPayrollPayslipTemplateListItem } from '@/services/hrms/globalPayroll';

import { GlobalPayrollShell } from '../components/GlobalPayrollShell';
import { PayslipTemplateLibraryTable } from '../components/PayslipTemplateLibraryTable';
import { GLOBAL_PAYROLL_ROUTES } from '../constants/globalPayroll.constants';
import {
  useCreatePayslipTemplate,
  useDeactivatePayslipTemplate,
  useDuplicatePayslipTemplate,
  useGlobalPayrollConfigurationProfiles,
  useGlobalPayrollCountries,
  useGlobalPayrollPayslipTemplates,
  usePublishPayslipTemplate,
  useValidatePayslipTemplate,
} from '../hooks/useGlobalPayroll';
import { createDefaultPayslipLayout } from '../utils/payslipTemplateDefaults';

export default function GlobalPayrollPayslipTemplatesPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [countryFilter, setCountryFilter] = useState('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [historyRow, setHistoryRow] = useState<GlobalPayrollPayslipTemplateListItem | null>(null);
  const [form, setForm] = useState({
    code: '',
    name: '',
    countryCode: 'AE',
    currencyCode: 'AED',
    configurationProfileId: '',
  });

  const listParams = useMemo(
    () => ({
      search: search.trim() || undefined,
      status: statusFilter === 'all' ? undefined : statusFilter,
      countryCode: countryFilter === 'all' ? undefined : countryFilter,
    }),
    [search, statusFilter, countryFilter],
  );

  const templates = useGlobalPayrollPayslipTemplates(listParams);
  const countries = useGlobalPayrollCountries();
  const profiles = useGlobalPayrollConfigurationProfiles();
  const create = useCreatePayslipTemplate();
  const duplicate = useDuplicatePayslipTemplate();
  const validate = useValidatePayslipTemplate();
  const publish = usePublishPayslipTemplate();
  const deactivate = useDeactivatePayslipTemplate();

  const countryOptions = useMemo(
    () =>
      (countries.data ?? []).map((c) => ({
        code: c.code,
        name: c.name,
      })),
    [countries.data],
  );

  function openDesigner(id: string) {
    navigate(`${GLOBAL_PAYROLL_ROUTES.payslipTemplateDesigner}?id=${encodeURIComponent(id)}`);
  }

  async function handleCreate() {
    try {
      const created = await create.mutateAsync({
        code: form.code.trim(),
        name: form.name.trim(),
        countryCode: form.countryCode,
        currencyCode: form.currencyCode || null,
        configurationProfileId: form.configurationProfileId || null,
        layout: createDefaultPayslipLayout(),
      });
      setCreateOpen(false);
      toast.success('Draft template created');
      openDesigner(created.id);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <GlobalPayrollShell
      title="Payslip Templates"
      description="Country-configurable payslip layouts bound to approved Global Payroll fields. Draft → Validate → Publish."
    >
      <PayslipTemplateLibraryTable
        rows={templates.data ?? []}
        loading={templates.isLoading}
        error={templates.isError ? getErrorMessage(templates.error) : null}
        onRetry={() => void templates.refetch()}
        search={search}
        onSearchChange={setSearch}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        countryFilter={countryFilter}
        onCountryFilterChange={setCountryFilter}
        countryOptions={countryOptions}
        onCreate={() => setCreateOpen(true)}
        onOpen={(row) => openDesigner(row.id)}
        onEdit={(row) => openDesigner(row.id)}
        onDuplicate={async (row) => {
          try {
            const copy = await duplicate.mutateAsync(row.id);
            toast.success('Template duplicated');
            openDesigner(copy.id);
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
        }}
        onPreview={(row) => openDesigner(row.id)}
        onValidate={async (row) => {
          try {
            const result = await validate.mutateAsync({ id: row.id });
            if (result.errors.length) toast.error(result.errors[0]);
            else toast.success('Template validated');
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
        }}
        onPublish={async (row) => {
          try {
            await publish.mutateAsync({
              id: row.id,
              payload: { pinToConfigurationProfile: true },
            });
            toast.success('Template published');
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
        }}
        onVersionHistory={(row) => setHistoryRow(row)}
        onDeactivate={async (row) => {
          try {
            await deactivate.mutateAsync({ id: row.id });
            toast.success('Template deactivated');
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
        }}
      />

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create payslip template</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Code</Label>
              <Input
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                placeholder="UAE-MONTHLY"
              />
            </div>
            <div>
              <Label>Name</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="UAE Monthly Payslip"
              />
            </div>
            <div>
              <Label>Country</Label>
              <Select
                value={form.countryCode}
                onValueChange={(v) => setForm((f) => ({ ...f, countryCode: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {countryOptions.map((c) => (
                    <SelectItem key={c.code} value={c.code}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Currency</Label>
              <Input
                value={form.currencyCode}
                onChange={(e) => setForm((f) => ({ ...f, currencyCode: e.target.value }))}
              />
            </div>
            <div>
              <Label>Configuration Profile (optional)</Label>
              <Select
                value={form.configurationProfileId || 'none'}
                onValueChange={(v) =>
                  setForm((f) => ({ ...f, configurationProfileId: v === 'none' ? '' : v }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select profile" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {(profiles.data ?? []).map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.legalEntityName} · {p.versionLabel} ({p.countryCode})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!form.code.trim() || !form.name.trim() || create.isPending}
              onClick={() => void handleCreate()}
            >
              Create Draft
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(historyRow)} onOpenChange={(open) => !open && setHistoryRow(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Version history — {historyRow?.name}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Current version: <strong>{historyRow?.currentVersionLabel}</strong> (
            {historyRow?.status}). Open the designer to review the full version list and create a
            new draft from a published version.
          </p>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setHistoryRow(null)}>
              Close
            </Button>
            {historyRow ? (
              <Button type="button" onClick={() => openDesigner(historyRow.id)}>
                Open Designer
              </Button>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </GlobalPayrollShell>
  );
}
