import { Link } from 'react-router';

import { Button } from '@/components/ui/button';
import { getErrorMessage } from '@/services/api/apiErrorHandler';

import { GLOBAL_PAYROLL_ROUTES } from '../constants/globalPayroll.constants';
import { useWorkspaceContext } from '../context/WorkspaceContext';
import {
  useGlobalPayrollPayslipTemplates,
  usePayslipTemplateBindings,
} from '../hooks/useGlobalPayroll';
import { PayslipTemplateLibraryTable } from './PayslipTemplateLibraryTable';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import {
  useCreatePayslipTemplate,
  useDeactivatePayslipTemplate,
  useDuplicatePayslipTemplate,
  useGlobalPayrollCountries,
  usePublishPayslipTemplate,
  useValidatePayslipTemplate,
} from '../hooks/useGlobalPayroll';
import { createDefaultPayslipLayout } from '../utils/payslipTemplateDefaults';

/** Compact library embedded in Configuration Workspace. Full designer opens on its route. */
export function PayslipTemplatesWorkspacePanel() {
  const navigate = useNavigate();
  const workspace = useWorkspaceContext();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [countryFilter, setCountryFilter] = useState('all');

  const listParams = useMemo(
    () => ({
      search: search.trim() || undefined,
      status: statusFilter === 'all' ? undefined : statusFilter,
      countryCode: countryFilter === 'all' ? undefined : countryFilter,
      configurationProfileId: workspace.profileId || undefined,
      organizationId: workspace.organizationId || undefined,
      legalEntityId: workspace.legalEntityId || undefined,
    }),
    [
      search,
      statusFilter,
      countryFilter,
      workspace.profileId,
      workspace.organizationId,
      workspace.legalEntityId,
    ],
  );

  const templates = useGlobalPayrollPayslipTemplates(listParams);
  const countries = useGlobalPayrollCountries();
  const create = useCreatePayslipTemplate();
  const duplicate = useDuplicatePayslipTemplate();
  const validate = useValidatePayslipTemplate();
  const publish = usePublishPayslipTemplate();
  const deactivate = useDeactivatePayslipTemplate();

  // Warm bindings for selected profile (used when opening designer).
  usePayslipTemplateBindings(workspace.profileId || null, null);

  function openDesigner(id: string) {
    navigate(`${GLOBAL_PAYROLL_ROUTES.payslipTemplateDesigner}?id=${encodeURIComponent(id)}`);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold">Payslip Templates</p>
          <p className="text-xs text-muted-foreground">
            Design and publish country-configurable payslip layouts. Bindings come from the approved
            Global Payroll field registry.
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link to={GLOBAL_PAYROLL_ROUTES.payslipTemplates}>Open full library</Link>
        </Button>
      </div>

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
        countryOptions={(countries.data ?? []).map((c) => ({ code: c.code, name: c.name }))}
        onCreate={async () => {
          try {
            const created = await create.mutateAsync({
              code: `PSL-${Date.now().toString(36).toUpperCase()}`,
              name: 'New Payslip Template',
              countryCode: 'AE',
              currencyCode: 'AED',
              configurationProfileId: workspace.profileId || null,
              organizationId: workspace.organizationId || null,
              legalEntityId: workspace.legalEntityId || null,
              layout: createDefaultPayslipLayout(),
            });
            toast.success('Draft created');
            openDesigner(created.id);
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
        }}
        onOpen={(row) => openDesigner(row.id)}
        onEdit={(row) => openDesigner(row.id)}
        onDuplicate={async (row) => {
          try {
            const copy = await duplicate.mutateAsync(row.id);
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
            else toast.success('Validated');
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
            toast.success('Published');
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
        }}
        onVersionHistory={(row) => openDesigner(row.id)}
        onDeactivate={async (row) => {
          try {
            await deactivate.mutateAsync({ id: row.id });
            toast.success('Deactivated');
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
        }}
      />
    </div>
  );
}
