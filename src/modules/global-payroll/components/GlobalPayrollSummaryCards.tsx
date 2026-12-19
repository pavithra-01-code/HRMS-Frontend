import { Building2, Globe2, Layers3, SlidersHorizontal } from 'lucide-react';

import { MetricCard } from '@/components/common/MetricCard';
import type { GlobalPayrollDashboard } from '@/services/hrms/globalPayroll';

interface GlobalPayrollSummaryCardsProps {
  data?: GlobalPayrollDashboard;
  loading?: boolean;
}

export function GlobalPayrollSummaryCards({ data, loading }: GlobalPayrollSummaryCardsProps) {
  const value = (n: number | undefined) => (loading ? '…' : String(n ?? 0));

  return (
    <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard
        label="Organizations"
        value={value(data?.organizations)}
        tone="primary"
        icon={Building2}
        className="px-3.5 py-2.5"
      />
      <MetricCard
        label="Legal Entities"
        value={value(data?.legalEntities)}
        tone="primary"
        icon={Layers3}
        className="px-3.5 py-2.5"
      />
      <MetricCard
        label="Countries"
        value={value(data?.countries)}
        tone="success"
        icon={Globe2}
        className="px-3.5 py-2.5"
      />
      <MetricCard
        label="Active Configurations"
        value={value(data?.activeConfigurations)}
        tone="warning"
        icon={SlidersHorizontal}
        className="px-3.5 py-2.5"
      />
    </div>
  );
}
