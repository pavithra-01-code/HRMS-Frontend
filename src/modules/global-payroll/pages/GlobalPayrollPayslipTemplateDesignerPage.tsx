import { Link, useNavigate, useSearchParams } from 'react-router';

import { Button } from '@/components/ui/button';
import { getErrorMessage } from '@/services/api/apiErrorHandler';

import { GlobalPayrollShell } from '../components/GlobalPayrollShell';
import { PayslipTemplateDesignerPanel } from '../components/PayslipTemplateDesignerPanel';
import { GLOBAL_PAYROLL_ROUTES } from '../constants/globalPayroll.constants';
import {
  useGlobalPayrollPayslipTemplate,
  usePayslipTemplateBindings,
} from '../hooks/useGlobalPayroll';

export default function GlobalPayrollPayslipTemplateDesignerPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const id = params.get('id');
  const template = useGlobalPayrollPayslipTemplate(id);
  const bindings = usePayslipTemplateBindings(
    template.data?.configurationProfileId,
    template.data?.countryCode,
  );

  if (!id) {
    return (
      <GlobalPayrollShell title="Payslip Template Designer">
        <div className="rounded-md border px-4 py-8 text-center">
          <p className="text-sm text-muted-foreground">No template selected.</p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to={GLOBAL_PAYROLL_ROUTES.runDesk}>Back to Run Payroll</Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link to={GLOBAL_PAYROLL_ROUTES.payslipTemplates}>Template library</Link>
            </Button>
          </div>
        </div>
      </GlobalPayrollShell>
    );
  }

  if (template.isLoading) {
    return (
      <GlobalPayrollShell title="Payslip Template Designer">
        <p className="text-sm text-muted-foreground">Loading template…</p>
      </GlobalPayrollShell>
    );
  }

  if (template.isError || !template.data) {
    return (
      <GlobalPayrollShell title="Payslip Template Designer">
        <div className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-6 text-center">
          <p className="text-sm text-destructive">{getErrorMessage(template.error)}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => void template.refetch()}
          >
            Retry
          </Button>
        </div>
      </GlobalPayrollShell>
    );
  }

  return (
    <GlobalPayrollShell
      title="Payslip Template Designer"
      description={
        <span className="text-xs text-muted-foreground">
          <Link
            to={GLOBAL_PAYROLL_ROUTES.runDesk}
            className="text-primary hover:underline"
          >
            Run Payroll
          </Link>
          {' / '}
          Payslip Templates / Designer · {template.data.code}
        </span>
      }
    >
      <PayslipTemplateDesignerPanel
        template={template.data}
        bindings={bindings.data ?? []}
        onBack={() => navigate(GLOBAL_PAYROLL_ROUTES.runDesk)}
        onCloseLibrary={() => navigate(GLOBAL_PAYROLL_ROUTES.payslipTemplates)}
      />
    </GlobalPayrollShell>
  );
}
