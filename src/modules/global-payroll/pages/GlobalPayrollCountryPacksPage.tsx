import { Badge } from '@/components/ui/badge';

import { CountryPacksWorkspacePanel } from '../components/CountryPacksWorkspacePanel';
import { GlobalPayrollShell } from '../components/GlobalPayrollShell';

export default function GlobalPayrollCountryPacksPage() {
  return (
    <GlobalPayrollShell
      title="Country Packs"
      description="Manage country payroll packs with versioned templates and legal entity assignments."
      actions={
        <Badge variant="secondary" className="bg-primary/12 text-primary">
          Global Payroll
        </Badge>
      }
    >
      <CountryPacksWorkspacePanel />
    </GlobalPayrollShell>
  );
}
