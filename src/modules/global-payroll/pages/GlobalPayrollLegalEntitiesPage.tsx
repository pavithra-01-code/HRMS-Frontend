import { Badge } from '@/components/ui/badge';

import { GlobalPayrollShell } from '../components/GlobalPayrollShell';
import { LegalEntitiesWorkspacePanel } from '../components/LegalEntitiesWorkspacePanel';

export default function GlobalPayrollLegalEntitiesPage() {
  return (
    <GlobalPayrollShell
      title="Legal Entities"
      description="Manage country-specific legal entities used for Global Payroll processing."
      actions={
        <Badge variant="secondary" className="bg-primary/12 text-primary">
          Global Payroll
        </Badge>
      }
    >
      <LegalEntitiesWorkspacePanel />
    </GlobalPayrollShell>
  );
}
