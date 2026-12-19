import { Badge } from '@/components/ui/badge';

import { DemoPackageInstallPanel } from '../components/DemoPackageInstallPanel';
import { GlobalPayrollShell } from '../components/GlobalPayrollShell';
import { WorkspaceProvider } from '../context/WorkspaceContext';

/**
 * Mounts the existing Demo Package + India Mapping panels with optional workspace
 * context query params (organizationId / legalEntityId / profileId).
 * Installs remain Draft; never auto-publishes.
 */
export default function GlobalPayrollDemoPackagesPage() {
  return (
    <GlobalPayrollShell
      title="Demo Packages & Mapping"
      description="Preview and install country demo catalogs (Draft). India mapping is idempotent and skips existing rows."
      actions={
        <Badge variant="secondary" className="bg-primary/12 text-primary">
          Global Payroll
        </Badge>
      }
    >
      <WorkspaceProvider>
        <DemoPackageInstallPanel />
      </WorkspaceProvider>
    </GlobalPayrollShell>
  );
}
