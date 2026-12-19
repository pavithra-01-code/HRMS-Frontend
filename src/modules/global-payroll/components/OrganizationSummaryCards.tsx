import { Building2, CheckCircle2, Globe2, Layers3 } from 'lucide-react';

import { MetricCard } from '@/components/common/MetricCard';
import type { GlobalPayrollOrganizationSummary } from '@/services/hrms/globalPayroll';

interface OrganizationSummaryCardsProps {
  data?: GlobalPayrollOrganizationSummary;
  loading?: boolean;
}

export function OrganizationSummaryCards({ data, loading }: OrganizationSummaryCardsProps) {
  const value = (n: number | undefined) => (loading ? '…' : String(n ?? 0));

  return (
    <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard
        label="Total Organizations"
        value={value(data?.totalOrganizations)}
        tone="primary"
        icon={Building2}
        className="px-3.5 py-2.5"
      />
      <MetricCard
        label="Active Organizations"
        value={value(data?.activeOrganizations)}
        tone="success"
        icon={CheckCircle2}
        className="px-3.5 py-2.5"
      />
      <MetricCard
        label="Total Legal Entities"
        value={value(data?.totalLegalEntities)}
        tone="primary"
        icon={Layers3}
        className="px-3.5 py-2.5"
      />
      <MetricCard
        label="Countries Covered"
        value={value(data?.countriesCovered)}
        tone="warning"
        icon={Globe2}
        className="px-3.5 py-2.5"
      />
    </div>
  );
}
