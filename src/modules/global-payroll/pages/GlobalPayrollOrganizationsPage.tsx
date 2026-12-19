import { Badge } from '@/components/ui/badge';

import { GlobalPayrollShell } from '../components/GlobalPayrollShell';
import { OrganizationsWorkspacePanel } from '../components/OrganizationsWorkspacePanel';

export default function GlobalPayrollOrganizationsPage() {
  return (
    <GlobalPayrollShell
      title="Organizations"
      description="Manage corporate organizations and their associated legal entities."
      actions={
        <Badge variant="secondary" className="bg-primary/12 text-primary">
          Global Payroll
        </Badge>
      }
    >
      <OrganizationsWorkspacePanel />
    </GlobalPayrollShell>
  );
}
